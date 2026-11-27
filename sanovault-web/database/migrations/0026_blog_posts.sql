CREATE TABLE blog_posts (
  distribb_id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  content_html TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  image_alt TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL,
  CHECK (NOT is_published OR published_at IS NOT NULL)
);

CREATE INDEX blog_posts_publication_idx
  ON blog_posts (published_at DESC, slug) WHERE is_published;

CREATE TABLE distribb_deliveries (
  delivery_key TEXT PRIMARY KEY
);

-- A delivery can contain several articles. Apply it atomically and serialize
-- deliveries so a retry or a concurrent edit always sees the committed state.
CREATE FUNCTION apply_distribb_delivery(articles JSONB, update_event BOOLEAN, idempotency_key TEXT)
RETURNS TABLE (slug TEXT, is_published BOOLEAN)
LANGUAGE plpgsql AS $$
DECLARE
  article JSONB;
  incoming blog_posts;
  existing blog_posts;
  update_only BOOLEAN;
  replay BOOLEAN := FALSE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('sanovault:distribb')::BIGINT);

  IF idempotency_key IS NOT NULL THEN
    INSERT INTO distribb_deliveries VALUES (idempotency_key) ON CONFLICT DO NOTHING;
    replay := NOT FOUND;
  END IF;

  FOR article IN SELECT value FROM jsonb_array_elements(articles) LOOP
    incoming := jsonb_populate_record(NULL::blog_posts, article);
    IF incoming.slug = 'connection-test' THEN
      slug := incoming.slug;
      is_published := FALSE;
      RETURN NEXT;
      CONTINUE;
    END IF;

    update_only := update_event OR COALESCE((article->>'update_only')::BOOLEAN, FALSE);

    SELECT p.* INTO existing FROM blog_posts p WHERE p.distribb_id = incoming.distribb_id;
    IF NOT FOUND THEN
      IF replay OR update_only THEN
        RAISE EXCEPTION 'Article not found for update' USING ERRCODE = 'P0002';
      END IF;

      incoming.description := COALESCE(incoming.description, '');
      incoming.image_alt := COALESCE(incoming.image_alt, '');
      incoming.author := COALESCE(incoming.author, '');
      INSERT INTO blog_posts SELECT (incoming).* RETURNING * INTO existing;
    ELSIF NOT replay AND (
      incoming.updated_at > existing.updated_at
      OR (incoming.updated_at = existing.updated_at AND incoming.is_published AND NOT existing.is_published)
    )
      AND (update_only OR (incoming.is_published AND NOT existing.is_published)) THEN
      UPDATE blog_posts p SET
        title = incoming.title,
        content_html = incoming.content_html,
        description = COALESCE(incoming.description, p.description),
        image_url = CASE WHEN article ? 'image_url' THEN incoming.image_url ELSE p.image_url END,
        image_alt = COALESCE(incoming.image_alt, p.image_alt),
        author = COALESCE(incoming.author, p.author),
        is_published = incoming.is_published,
        published_at = COALESCE(p.published_at, incoming.published_at),
        updated_at = incoming.updated_at
      WHERE p.distribb_id = incoming.distribb_id
      RETURNING p.* INTO existing;
    END IF;

    slug := existing.slug;
    is_published := existing.is_published;
    RETURN NEXT;
  END LOOP;
END;
$$;
