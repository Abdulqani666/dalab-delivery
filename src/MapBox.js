import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSettings } from './settings';

// OpenStreetMap through Leaflet inside a WebView (no Google key needed).
// points: [{ lat, lng, color, label }]
export default function MapBox({ points = [], height = 200 }) {
  const { colors, isDark } = useSettings();
  const valid = points.filter((p) => p && typeof p.lat === 'number' && typeof p.lng === 'number');
  const html = useMemo(() => {
    const data = JSON.stringify(valid);
    const tiles = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#m{height:100%;margin:0;background:${colors.bg}}.pin{width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.5)}</style></head>
<body><div id="m"></div><script>
var pts=${data};
var map=L.map('m',{zoomControl:false,attributionControl:false}).setView([pts[0].lat,pts[0].lng],15);
L.tileLayer('${tiles}',{maxZoom:19}).addTo(map);
var b=[];
pts.forEach(function(p){
  var ic=L.divIcon({className:'',html:'<div class="pin" style="background:'+p.color+'"></div>',iconSize:[18,18],iconAnchor:[9,9]});
  L.marker([p.lat,p.lng],{icon:ic}).addTo(map).bindTooltip(p.label||'');
  b.push([p.lat,p.lng]);
});
if(b.length>1)map.fitBounds(b,{padding:[40,40],maxZoom:16});
</script></body></html>`;
  }, [JSON.stringify(valid), isDark, colors.bg]);

  if (valid.length === 0) return null;
  return (
    <View style={[styles.box, { height, borderColor: colors.border }]}>
      <WebView
        key={JSON.stringify(valid)}
        originWhitelist={['*']}
        source={{ html }}
        style={{ flex: 1, backgroundColor: colors.bg }}
        scrollEnabled={false}
        javaScriptEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 18, overflow: 'hidden', borderWidth: 1 },
});
