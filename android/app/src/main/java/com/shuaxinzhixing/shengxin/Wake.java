package com.shuaxinzhixing.shengxin;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 开机、升级、改时间后，把提醒重新排上。 */
public class Wake extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Plan.arm(c);
        Plan.pull(c, goAsync());
    }
}
