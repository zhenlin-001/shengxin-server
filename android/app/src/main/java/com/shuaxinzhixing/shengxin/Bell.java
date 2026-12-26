package com.shuaxinzhixing.shengxin;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 闹钟到点、定时取提醒、通知上的两个按钮。只收本应用自己发的。 */
public class Bell extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction() == null ? "" : i.getAction();
        if (a.equals("ring")) {
            PendingResult r = goAsync();
            if (Plan.ring(c) > 0) Tone.remind(c.getApplicationContext(), r::finish);
            else r.finish();
        } else if (a.equals("pull")) {
            Plan.arm(c);
            Plan.pull(c, goAsync());
        } else if (a.startsWith("done:") || a.startsWith("later:")) {
            c.getSystemService(NotificationManager.class).cancel(i.getIntExtra("n", 0));
            if (a.startsWith("later:")) Plan.later(c, i.getStringExtra("item"), 600000);
            else {
                Tone.done(c.getApplicationContext());
                Plan.done(c, i.getStringExtra("item"), goAsync());
            }
        }
    }
}
