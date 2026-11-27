import { MarketingShell } from '@/components/marketing/MarketingShell';
import './blog.css';

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <MarketingShell>{children}</MarketingShell>;
}
