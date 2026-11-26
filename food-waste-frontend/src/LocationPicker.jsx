
import { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const defaultPosition = [17.4948, 78.3996]; // Kukatpally area

function MapClick({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect([
        event.latlng.lat,
        event.latlng.lng,
      ]);
    },
  });

  return null;
}

export default function LocationPicker({ onLocationSelect }) {
  const [position, setPosition] = useState(defaultPosition);

  function selectPosition(coords) {
    setPosition(coords);
    onLocationSelect({
      latitude: coords[0],
      longitude: coords[1],
    });
  }

  return (
    <div>
      <p>Click the map to select the food pickup location.</p>

      <MapContainer
        center={defaultPosition}
        zoom={13}
        style={{ height: '350px', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClick onSelect={selectPosition} />

        <Marker
          position={position}
          eventHandlers={{
            dragend(event) {
              const point = event.target.getLatLng();
              selectPosition([point.lat, point.lng]);
            },
          }}
          draggable
        />
      </MapContainer>

      <p>
        Selected coordinates: {position[0].toFixed(5)}, {position[1].toFixed(5)}
      </p>
    </div>
  );
}
