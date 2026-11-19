import 'dart:io';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

class ForegroundNotifications {
  ForegroundNotifications._();

  static const _channel = AndroidNotificationChannel(
    'sanovault_alerts',
    'SanoVault alerts',
    description: 'Report updates and other SanoVault alerts.',
    importance: Importance.max,
    playSound: true,
  );

  static final _plugin = FlutterLocalNotificationsPlugin();

  static Future<void> initialize() async {
    if (!Platform.isAndroid) return;

    await _plugin.initialize(
      settings: const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
      ),
    );
    await _plugin
        .resolvePlatformSpecificImplementation<
          AndroidFlutterLocalNotificationsPlugin
        >()
        ?.createNotificationChannel(_channel);
  }

  static Future<void> show(RemoteMessage message) async {
    if (!Platform.isAndroid) return;
    final notification = message.notification;
    if (notification == null) return;

    final reviewCount =
        int.tryParse(message.data['needsReviewCount']?.toString() ?? '') ?? 0;
    try {
      await _plugin.show(
        id:
            message.messageId?.hashCode ??
            DateTime.now().millisecondsSinceEpoch & 0x7fffffff,
        title: notification.title ?? 'SanoVault',
        body: notification.body ?? '',
        notificationDetails: NotificationDetails(
          android: AndroidNotificationDetails(
            _channel.id,
            _channel.name,
            channelDescription: _channel.description,
            importance: Importance.max,
            priority: Priority.high,
            playSound: true,
            number: reviewCount,
          ),
        ),
      );
    } catch (error) {
      debugPrint(
        '[push-debug] foreground notification failed: ${error.runtimeType}',
      );
    }
  }
}
