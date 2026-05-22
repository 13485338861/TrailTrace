package com.mocktrace.app;

import android.app.AppOpsManager;
import android.content.Context;
import android.location.Criteria;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MockLocation")
public class MockLocationPlugin extends Plugin {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private LocationManager locationManager;
    private boolean active = false;
    private double lat = 0;
    private double lng = 0;
    private float accuracy = 5f;

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (!active) return;
            try {
                publishLocation(LocationManager.GPS_PROVIDER);
                publishLocation(LocationManager.NETWORK_PROVIDER);
                handler.postDelayed(this, 1000);
            } catch (SecurityException error) {
                active = false;
            }
        }
    };

    @Override
    public void load() {
        locationManager = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
    }

    @PluginMethod
    public void startMockLocation(PluginCall call) {
        Double nextLat = call.getDouble("lat");
        Double nextLng = call.getDouble("lng");
        Double nextAccuracy = call.getDouble("accuracy", 5.0);

        if (nextLat == null || nextLng == null || !isValidCoordinate(nextLat, nextLng)) {
            call.reject("请输入有效经纬度");
            return;
        }

        lat = nextLat;
        lng = nextLng;
        accuracy = Math.max(1f, nextAccuracy.floatValue());

        try {
            ensureProvider(LocationManager.GPS_PROVIDER);
            ensureProvider(LocationManager.NETWORK_PROVIDER);
            active = true;
            handler.removeCallbacks(tick);
            tick.run();
            call.resolve(state());
        } catch (SecurityException error) {
            active = false;
            call.reject("请在开发者选项中将本应用设为模拟位置信息应用");
        } catch (Exception error) {
            active = false;
            call.reject(error.getMessage() != null ? error.getMessage() : "开启模拟定位失败");
        }
    }

    @PluginMethod
    public void stopMockLocation(PluginCall call) {
        active = false;
        handler.removeCallbacks(tick);
        removeProvider(LocationManager.GPS_PROVIDER);
        removeProvider(LocationManager.NETWORK_PROVIDER);
        call.resolve(state());
    }

    @PluginMethod
    public void isMockLocationEnabled(PluginCall call) {
        call.resolve(state());
    }

    private boolean isValidCoordinate(double valueLat, double valueLng) {
        return valueLat >= -90 && valueLat <= 90 && valueLng >= -180 && valueLng <= 180;
    }

    private void ensureProvider(String provider) {
        try {
            locationManager.addTestProvider(
                provider,
                false,
                false,
                false,
                false,
                true,
                true,
                true,
                Criteria.POWER_LOW,
                Criteria.ACCURACY_FINE
            );
        } catch (IllegalArgumentException ignored) {
            // Provider already exists as a test provider or system provider.
        }
        locationManager.setTestProviderEnabled(provider, true);
        publishLocation(provider);
    }

    private void publishLocation(String provider) {
        Location location = new Location(provider);
        location.setLatitude(lat);
        location.setLongitude(lng);
        location.setAccuracy(accuracy);
        location.setAltitude(0);
        location.setSpeed(0);
        location.setBearing(0);
        location.setTime(System.currentTimeMillis());
        location.setElapsedRealtimeNanos(SystemClock.elapsedRealtimeNanos());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            location.setMock(true);
        }
        locationManager.setTestProviderLocation(provider, location);
    }

    private void removeProvider(String provider) {
        try {
            locationManager.setTestProviderEnabled(provider, false);
        } catch (Exception ignored) {
        }
        try {
            locationManager.removeTestProvider(provider);
        } catch (Exception ignored) {
        }
    }

    private boolean canMockLocation() {
        try {
            AppOpsManager appOps = (AppOpsManager) getContext().getSystemService(Context.APP_OPS_SERVICE);
            int mode;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                mode = appOps.unsafeCheckOpNoThrow(
                    AppOpsManager.OPSTR_MOCK_LOCATION,
                    Process.myUid(),
                    getContext().getPackageName()
                );
            } else {
                mode = appOps.checkOpNoThrow(
                    AppOpsManager.OPSTR_MOCK_LOCATION,
                    Process.myUid(),
                    getContext().getPackageName()
                );
            }
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception ignored) {
            return false;
        }
    }

    private JSObject state() {
        JSObject result = new JSObject();
        result.put("enabled", active);
        result.put("canMock", canMockLocation());
        return result;
    }
}
