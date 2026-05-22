import { useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Geolocation } from '@capacitor/geolocation';
import CachedTileLayer from './CachedTileLayer';
import { TILE_SOURCES, type TileSource } from './tileSources';
import { gcj02ToWgs84, wgs84ToGcj02 } from './utils';
import { MockLocation } from './mockLocation';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(delete (L.Icon.Default.prototype as any)._getIconUrl);
L.Icon.Default.mergeOptions({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow });

type LatLngTuple = [number, number];

interface TargetLocation {
  name: string;
  lat: number;
  lng: number;
}

interface SearchResult extends TargetLocation {
  source: string;
}

const DEFAULT_CENTER: LatLngTuple = [31.2304, 121.4737];
const DEFAULT_TILE_SOURCE = TILE_SOURCES.find(source => source.id === 'osm') ?? TILE_SOURCES[0];

const targetIcon = new L.DivIcon({
  html: '<div class="target-marker"></div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const currentIcon = new L.DivIcon({
  html: '<div class="current-marker"></div>',
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function MapClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function parseCoordinates(input: string): TargetLocation | null {
  const match = input.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;

  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  return {
    name: `坐标 ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
    lat,
    lng,
  };
}

function formatCoord(value: number): string {
  return value.toFixed(6);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function App() {
  const [tileSource, setTileSource] = useState<TileSource>(DEFAULT_TILE_SOURCE);
  const [currentPos, setCurrentPos] = useState<TargetLocation | null>(null);
  const [target, setTarget] = useState<TargetLocation>({
    name: '上海人民广场',
    lat: 31.2304,
    lng: 121.4737,
  });
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isMocking, setIsMocking] = useState(false);
  const [statusText, setStatusText] = useState('请选择目标位置，然后开启模拟定位');
  const [errorText, setErrorText] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [manualLat, setManualLat] = useState(formatCoord(target.lat));
  const [manualLng, setManualLng] = useState(formatCoord(target.lng));
  const mapRef = useRef<L.Map | null>(null);

  const needConvert = tileSource.crs === 'gcj02';
  const toDisplay = (lat: number, lng: number): LatLngTuple =>
    needConvert ? wgs84ToGcj02(lat, lng) : [lat, lng];
  const fromDisplay = (lat: number, lng: number): LatLngTuple =>
    needConvert ? gcj02ToWgs84(lat, lng) : [lat, lng];

  const targetDisplay = toDisplay(target.lat, target.lng);
  const currentDisplay = currentPos ? toDisplay(currentPos.lat, currentPos.lng) : null;

  async function refreshMockStatus() {
    try {
      const state = await MockLocation.isMockLocationEnabled();
      setIsMocking(state.enabled);
      if (!state.canMock) {
        setStatusText('请在开发者选项中将本应用设为模拟位置信息应用');
      }
    } catch {
      setStatusText('模拟定位状态暂不可用');
    }
  }

  async function locateDevice() {
    try {
      const permissions = await Geolocation.checkPermissions();
      if (permissions.location === 'prompt' || permissions.location === 'prompt-with-rationale') {
        const requested = await Geolocation.requestPermissions();
        if (requested.location !== 'granted') return;
      }
      if (permissions.location === 'denied') return;

      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
      setCurrentPos({
        name: '当前定位',
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
    } catch {
      // The app remains usable even when current location is unavailable.
    }
  }

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(targetDisplay, Math.max(mapRef.current.getZoom(), 15));
    }
  }, [targetDisplay]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void refreshMockStatus();
      void locateDevice();
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const setTargetLocation = (next: TargetLocation) => {
    setTarget(next);
    setManualLat(formatCoord(next.lat));
    setManualLng(formatCoord(next.lng));
    setErrorText('');
    setSearchResults([]);
  };

  const handleMapPick = (lat: number, lng: number) => {
    const [wgsLat, wgsLng] = fromDisplay(lat, lng);
    setTargetLocation({
      name: '地图选点',
      lat: wgsLat,
      lng: wgsLng,
    });
  };

  const handleManualApply = () => {
    const parsed = parseCoordinates(`${manualLat},${manualLng}`);
    if (!parsed) {
      setErrorText('请输入有效经纬度，例如 31.230400, 121.473700');
      return;
    }
    setTargetLocation({ ...parsed, name: '手动坐标' });
  };

  const handleSearch = async () => {
    const query = searchText.trim();
    if (!query) return;

    const parsed = parseCoordinates(query);
    if (parsed) {
      setTargetLocation(parsed);
      return;
    }

    setIsSearching(true);
    setErrorText('');
    try {
      const params = new URLSearchParams({
        q: query,
        format: 'jsonv2',
        limit: '5',
        addressdetails: '1',
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);
      if (!response.ok) throw new Error(`搜索失败 ${response.status}`);
      const data = await response.json() as Array<{ display_name: string; lat: string; lon: string }>;
      const results = data
        .map(item => ({
          name: item.display_name,
          lat: Number(item.lat),
          lng: Number(item.lon),
          source: 'OpenStreetMap',
        }))
        .filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lng));
      setSearchResults(results);
      if (results.length === 0) setErrorText('没有找到地点，可以直接输入经纬度');
    } catch (error) {
      setErrorText(`搜索不可用：${getErrorMessage(error)}。你仍可输入经纬度或点选地图。`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleStartMock = async () => {
    setErrorText('');
    try {
      const result = await MockLocation.startMockLocation({
        lat: target.lat,
        lng: target.lng,
        accuracy: 5,
      });
      setIsMocking(result.enabled);
      setStatusText(`正在模拟：${target.name}`);
    } catch (error) {
      setIsMocking(false);
      setErrorText(getErrorMessage(error));
      setStatusText('开启失败，请确认已在开发者选项中选择本应用');
    }
  };

  const handleStopMock = async () => {
    setErrorText('');
    try {
      await MockLocation.stopMockLocation();
      setIsMocking(false);
      setStatusText('模拟定位已关闭');
    } catch (error) {
      setErrorText(getErrorMessage(error));
    }
  };

  const center = currentDisplay ?? targetDisplay ?? DEFAULT_CENTER;

  return (
    <div className="mock-app">
      <MapContainer
        center={center}
        zoom={15}
        className="mock-map"
        zoomControl={false}
        ref={(map) => { if (map) mapRef.current = map; }}
      >
        <CachedTileLayer source={tileSource} offlineMode={false} />
        <MapClickHandler onPick={handleMapPick} />
        {currentDisplay && <Marker position={currentDisplay} icon={currentIcon} />}
        <Marker position={targetDisplay} icon={targetIcon} />
      </MapContainer>

      <header className="mock-header">
        <div>
          <div className="mock-title">MockTrace</div>
          <div className={`mock-state ${isMocking ? 'on' : 'off'}`}>
            {isMocking ? '模拟定位已开启' : '模拟定位未开启'}
          </div>
        </div>
        <button className="icon-btn" type="button" onClick={() => setShowSettings(value => !value)} title="地图源">
          ⚙
        </button>
      </header>

      <section className="search-panel">
        <div className="search-row">
          <input
            value={searchText}
            onChange={event => setSearchText(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter') void handleSearch(); }}
            placeholder="搜索地点或输入经纬度"
          />
          <button type="button" onClick={handleSearch} disabled={isSearching}>
            {isSearching ? '搜索中' : '搜索'}
          </button>
        </div>
        {searchResults.length > 0 && (
          <div className="result-list">
            {searchResults.map(result => (
              <button
                type="button"
                key={`${result.lat}-${result.lng}-${result.name}`}
                onClick={() => setTargetLocation(result)}
              >
                <span>{result.name}</span>
                <small>{formatCoord(result.lat)}, {formatCoord(result.lng)}</small>
              </button>
            ))}
          </div>
        )}
      </section>

      {showSettings && (
        <section className="source-panel">
          <div className="panel-title">地图源</div>
          <div className="source-grid">
            {TILE_SOURCES.map(source => (
              <button
                type="button"
                key={source.id}
                className={tileSource.id === source.id ? 'active' : ''}
                onClick={() => setTileSource(source)}
              >
                <span>{source.name}</span>
                <small>{source.crs === 'gcj02' ? 'GCJ-02' : 'WGS-84'}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="target-panel">
        <div className="panel-title">目标位置</div>
        <div className="target-name">{target.name}</div>
        <div className="coord-grid">
          <label>
            <span>纬度</span>
            <input value={manualLat} inputMode="decimal" onChange={event => setManualLat(event.target.value)} />
          </label>
          <label>
            <span>经度</span>
            <input value={manualLng} inputMode="decimal" onChange={event => setManualLng(event.target.value)} />
          </label>
          <button type="button" onClick={handleManualApply}>应用坐标</button>
        </div>
        <div className="status-text">{statusText}</div>
        {errorText && <div className="error-text">{errorText}</div>}
        <div className="action-row">
          <button className="secondary-btn" type="button" onClick={locateDevice}>刷新当前位置</button>
          {isMocking ? (
            <button className="danger-btn" type="button" onClick={handleStopMock}>关闭模拟定位</button>
          ) : (
            <button className="primary-btn" type="button" onClick={handleStartMock}>开启模拟定位</button>
          )}
        </div>
      </section>
    </div>
  );
}
