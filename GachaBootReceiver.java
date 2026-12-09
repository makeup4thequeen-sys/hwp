
package com.highwaypursuit.game;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
public class GachaBootReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context context, Intent intent) {
  SharedPreferences p=context.getSharedPreferences(GachaAlarmReceiver.PREFS,Context.MODE_PRIVATE);
  if(p.getBoolean("enabled",false)) GachaAlarmReceiver.schedule(context,p.getLong("when",0),p.getString("car","a new car"));
 }
}
