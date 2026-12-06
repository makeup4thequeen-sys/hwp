
package com.highwaypursuit.game;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class GachaAlarmReceiver extends BroadcastReceiver {
    static final String PREFS = "hp_gacha_notifications";
    static final String CHANNEL = "gacha_rotation";
    private static final long ROTATION_MS = 10800000L;
    private static final String[] CARS = {"Apex Revenant","Emberline Raptor","Ironclad Bastion","Ghost Circuit","Sandstorm Jackal","Thunderhead XL","Nightfall GT","Rift Runner","Wrecking Saint","Helix Interceptor"};

    static void schedule(Context context, long when, String car) {
        if (when <= System.currentTimeMillis()) {
            long slot = System.currentTimeMillis() / ROTATION_MS;
            when = (slot + 1) * ROTATION_MS;
            car = CARS[(int)(((slot + 1) % CARS.length + CARS.length) % CARS.length)];
        }
        Intent intent = new Intent(context, GachaAlarmReceiver.class).putExtra("car", car);
        PendingIntent pi = PendingIntent.getBroadcast(context, 9031, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = (AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("enabled", true).putLong("when", when).putString("car", car).apply();
    }
    static void cancel(Context context) {
        Intent intent = new Intent(context, GachaAlarmReceiver.class);
        PendingIntent pi = PendingIntent.getBroadcast(context, 9031, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        ((AlarmManager)context.getSystemService(Context.ALARM_SERVICE)).cancel(pi);
    }
    @Override public void onReceive(Context context, Intent intent) {
        if (!context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("enabled", false)) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Limited Car Gacha", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("Alerts when a new featured Highway Pursuit car arrives.");
            ((NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE)).createNotificationChannel(channel);
        }
        String car = intent.getStringExtra("car");
        if (car == null) car = "a new car";
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
        b.setSmallIcon(context.getApplicationInfo().icon).setContentTitle("New Highway Pursuit gacha car!")
         .setContentText(car + " is now featured in the Limited Car Gacha.")
         .setAutoCancel(true).setCategory(Notification.CATEGORY_EVENT);
        ((NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE)).notify(9031, b.build());
        long slot = System.currentTimeMillis() / ROTATION_MS;
        long next = (slot + 1) * ROTATION_MS;
        String nextCar = CARS[(int)(((slot + 1) % CARS.length + CARS.length) % CARS.length)];
        schedule(context, next, nextCar);
    }
}
