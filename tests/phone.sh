#!/bin/bash
# 在模拟手机上装安装包：能打开；存一条一分钟后的提醒，到点真的弹通知；通知上点“10 分钟后再叫”能重新排上
set -ex
P=com.shuaxinzhixing.shengxin; mkdir -p phone; for k in 1 2 3 4 5; do adb root && break; sleep 5; adb wait-for-device; done; sleep 4; adb wait-for-device
adb install android/app/build/outputs/apk/release/app-release.apk
adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 12; adb exec-out screencap -p > phone/open.png; adb shell dumpsys activity activities | grep -m1 "ResumedActivity.*$P"
adb logcat -d > phone/log1.txt; ! grep -E "FATAL EXCEPTION" phone/log1.txt; grep -i "chromium.*Uncaught" phone/log1.txt && exit 1 || true
adb shell am force-stop $P
AT=$(adb shell date -d "@$(( $(adb shell date +%s | tr -d '\r') + 90 ))" +%Y-%m-%dT%H:%M | tr -d '\r'); DAY=${AT%T*}
cat > plan.xml <<X
<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map><string name="list">[{&quot;k&quot;:&quot;aaaaaaaaaaaaaaa|10&quot;,&quot;id&quot;:&quot;aaaaaaaaaaaaaaa&quot;,&quot;orig&quot;:&quot;&quot;,&quot;at&quot;:&quot;$AT&quot;,&quot;title&quot;:&quot;TEST-MEETING&quot;,&quot;date&quot;:&quot;$DAY&quot;,&quot;allDay&quot;:false,&quot;start&quot;:&quot;15:00&quot;,&quot;end&quot;:&quot;16:00&quot;}]</string><long name="last" value="1000" /></map>
X
U=$(adb shell stat -c %U /data/data/$P | tr -d '\r'); adb shell mkdir -p /data/data/$P/shared_prefs; adb push plan.xml /data/data/$P/shared_prefs/plan.xml; adb shell chown -R $U:$U /data/data/$P/shared_prefs; adb shell restorecon -R /data/data/$P
adb shell cmd media_session volume --stream 2 --set 5 || true; adb shell cmd media_session volume --stream 5 --set 5 || true; adb shell am broadcast --include-stopped-packages -n $P/.Bell -a pull; sleep 3
adb shell dumpsys alarm > phone/alarm.txt; grep -A6 "$P" phone/alarm.txt | head -40; grep -q "tag=\*walarm\*:ring" phone/alarm.txt
sleep 100; adb shell dumpsys notification --noredact > phone/note.txt; grep -q "TEST-MEETING" phone/note.txt
adb logcat -d -s sx-tone | tee phone/tone1.txt; grep -q "remind sound=true buzz=true" phone/tone1.txt; ! grep -qE "W sx-tone" phone/tone1.txt; adb shell dumpsys audio > phone/audio.txt; echo "--- 系统记到的播放："; grep -i "USAGE_NOTIFICATION_EVENT" phone/audio.txt | head -5; grep -qi "event:started\|state:started\|USAGE_NOTIFICATION_EVENT" phone/audio.txt
adb shell dumpsys vibrator_manager > phone/vib.txt 2>&1 || true; echo "--- 系统记到的震动："; grep -i "hasVibrator\|mVibratorIds" phone/vib.txt | head -3 || true; grep "$P" phone/vib.txt | head -4 | cut -c1-260 || true
# 调成静音：只震动，不出声；通知上点“做完了”也一样
adb shell cmd media_session volume --stream 2 --set 0; sleep 1; adb logcat -c; adb shell "am broadcast -n $P/.Bell -a later:q --es item '{\"k\":\"q\",\"title\":\"QUIET\",\"id\":\"\"}'" ; adb shell am force-stop $P
sed -i "s#&quot;at&quot;:&quot;$AT&quot;#\&quot;at\&quot;:\&quot;$(date -u -d '1 minute ago' +%Y-%m-%dT%H:%M)\&quot;#" plan.xml; adb push plan.xml /data/data/$P/shared_prefs/plan.xml; adb shell chown -R $U:$U /data/data/$P/shared_prefs; adb shell am broadcast --include-stopped-packages -n $P/.Bell -a ring; sleep 4
adb logcat -d -s sx-tone | tee phone/tone2.txt; grep -q "remind sound=false buzz=true" phone/tone2.txt
adb shell "am broadcast -n $P/.Bell -a done:x --es item '{\"k\":\"x\",\"id\":\"aaaaaaaaaaaaaaa\"}'"; sleep 2; adb logcat -d -s sx-tone | grep -q "done sound=false"; adb shell cmd media_session volume --stream 2 --set 5
adb shell cmd statusbar expand-notifications; sleep 3; adb exec-out screencap -p > phone/note.png
adb shell "am broadcast -n $P/.Bell -a later:x --es item '{\"k\":\"x\",\"title\":\"LATER\"}'"; sleep 2; adb shell cat /data/data/$P/shared_prefs/plan.xml | grep -q LATER; adb shell dumpsys alarm | grep -q "tag=\*walarm\*:ring"
adb logcat -d > phone/log2.txt; ! grep -E "FATAL EXCEPTION" phone/log2.txt; echo "模拟手机全部通过"
