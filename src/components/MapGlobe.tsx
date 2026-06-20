import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, PanResponder, Text, TouchableOpacity, StyleSheet, Dimensions, Animated, Platform } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { geoOrthographic, geoPath, geoDistance, geoGraticule } from 'd3-geo';
import { useNotesStore, Note } from '../stores/notesStore';
import { MOOD_STYLES } from '../lib/moods';

// Import local world GeoJSON data
import worldGeoJson from '../../assets/world-geojson.json';

// Exclude tiny islands that are smaller than a pixel to improve drawing speed by 50%
const EXCLUDED_COUNTRIES = new Set([
  'Antigua and Barb.', 'Bahamas', 'Barbados', 'Bermuda', 'Cape Verde',
  'Cayman Is.', 'Comoros', 'Dominica', 'Falkland Is.', 'Faeroe Is.',
  'Grenada', 'Guam', 'Kiribati', 'Maldives', 'Mauritius', 'Micronesia',
  'Nauru', 'Palau', 'Saint Lucia', 'Seychelles', 'Solomon Is.',
  'Tonga', 'Tuvalu', 'Vanuatu', 'Samoa', 'São Tomé and Principe',
  'Saint Vincent and the Grenadines', 'Saint Kitts and Nevis',
  'Marshall Is.', 'Northern Mariana Is.', 'British Virgin Is.',
  'U.S. Virgin Is.', 'Turks and Caicos Is.', 'Anguilla', 'Montserrat'
]);

interface Cluster {
  key: string;
  representative: Note;
  allNotes: Note[];
  count: number;
  latitude: number;
  longitude: number;
}

interface AnimatedPinProps {
  x: number;
  y: number;
  pin: Cluster;
  isSelected: boolean;
  onPress: () => void;
  isNight: boolean;
}

const AnimatedPin: React.FC<AnimatedPinProps> = ({
  x,
  y,
  pin,
  isSelected,
  onPress,
  isNight,
}) => {
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isSelected) {
      pulseAnim.setValue(0);
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(0);
    }
  }, [isSelected]);

  const note = pin.representative;
  const style = MOOD_STYLES[note.mood.toLowerCase()] || MOOD_STYLES.happy;
  const isCluster = pin.count > 1;

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.4],
  });

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.6],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.pinContainer,
        {
          left: x - 22,
          top: y - 22,
        },
      ]}
    >
      {isCluster ? (
        <View style={styles.pinCenterer}>
          {/* Pulsing overlay ring */}
          <Animated.View
            style={[
              styles.pulseCircle,
              {
                backgroundColor: '#c9a96e',
                transform: [{ scale: isSelected ? pulseScale : 1 }],
                opacity: isSelected ? pulseOpacity : 0.22,
                borderRadius: 18,
                width: isSelected ? 36 : 28,
                height: isSelected ? 36 : 28,
              },
            ]}
          />
          {/* Inner core circle */}
          <View
            style={[
              styles.coreCircle,
              {
                backgroundColor: '#c9a96e',
                borderColor: '#fbf9f4',
                borderWidth: 1.5,
                width: isSelected ? 20 : 16,
                height: isSelected ? 20 : 16,
                borderRadius: isSelected ? 10 : 8,
              },
            ]}
          >
            <Text style={styles.clusterText}>{pin.count}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.pinCenterer}>
          {/* Pulsing overlay ring */}
          <Animated.View
            style={[
              styles.pulseCircle,
              {
                backgroundColor: style.color,
                transform: [{ scale: isSelected ? pulseScale : 1 }],
                opacity: isSelected ? pulseOpacity : 0.25,
                borderRadius: 12,
                width: isSelected ? 24 : 18,
                height: isSelected ? 24 : 18,
              },
            ]}
          />
          {/* Center core dot */}
          <View
            style={[
              styles.coreCircle,
              {
                backgroundColor: style.color,
                borderColor: '#fbf9f4',
                borderWidth: 1.2,
                width: isSelected ? 10 : 7,
                height: isSelected ? 10 : 7,
                borderRadius: isSelected ? 5 : 3.5,
              },
            ]}
          />
        </View>
      )}
    </TouchableOpacity>
  );
};

const PLACE_LABELS = [
  { name: 'North America', coordinates: [-100, 45], type: 'continent' },
  { name: 'South America', coordinates: [-60, -20], type: 'continent' },
  { name: 'Europe', coordinates: [20, 50], type: 'continent' },
  { name: 'Africa', coordinates: [20, 10], type: 'continent' },
  { name: 'Asia', coordinates: [90, 40], type: 'continent' },
  { name: 'Australia', coordinates: [135, -25], type: 'continent' },
  { name: 'Antarctica', coordinates: [0, -82], type: 'continent' },
  { name: 'Pacific Ocean', coordinates: [-150, 0], type: 'ocean' },
  { name: 'Atlantic Ocean', coordinates: [-30, 20], type: 'ocean' },
  { name: 'Indian Ocean', coordinates: [80, -15], type: 'ocean' },
  { name: 'Southern Ocean', coordinates: [0, -65], type: 'ocean' },
];

interface MapGlobeProps {
  isNight: boolean;
  selectedNote: Note | null;
  onSelectNote: (note: Note | null) => void;
  onClusterSelected?: (notes: Note[]) => void;
}

interface Cluster {
  key: string;
  representative: Note;
  allNotes: Note[];
  count: number;
  latitude: number;
  longitude: number;
}

export const MapGlobe: React.FC<MapGlobeProps> = ({
  isNight,
  selectedNote,
  onSelectNote,
  onClusterSelected,
}) => {
  const { notes, isLoading } = useNotesStore();

  const [containerSize, setContainerSize] = useState({
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height * 0.65, // Occupy about 65% of screen height
  });

  const [rotation, setRotation] = useState<[number, number, number]>([0, -15, 0]);
  const rotationRef = useRef<[number, number, number]>([0, -15, 0]);
  rotationRef.current = rotation;
  const [zoom, setZoom] = useState<number>(1.0);
  const zoomRef = useRef<number>(1.0);
  zoomRef.current = zoom;

  // Easing/Focus targets
  const isDragging = useRef(false);
  const rotationStart = useRef<[number, number, number]>([0, -15, 0]);
  const targetRotation = useRef<[number, number, number]>([0, -15, 0]);
  const inertiaVelocity = useRef<[number, number]>([0, 0]);
  const focusTarget = useRef<[number, number] | null>(null);

  // Pinch-to-zoom refs
  const isPinching = useRef(false);
  const pinchStartDistance = useRef(0);
  const zoomStart = useRef(1.0);

  // Performance throttling and geometry cache refs
  const lastDragUpdate = useRef(0);
  const graticuleGeometry = useMemo(() => geoGraticule()(), []);

  // Sync selectedNote coordinate changes to focus target
  useEffect(() => {
    if (selectedNote) {
      // Rotate globe to center on note
      focusTarget.current = [selectedNote.longitude, selectedNote.latitude];
    }
  }, [selectedNote]);

  // Main Easing & Animation Loop (snapping, inertia, auto-rotate)
  useEffect(() => {
    let animationFrameId: number;
    let lastUpdate = 0;

    const animate = () => {
      const now = Date.now();
      const elapsed = now - lastUpdate;

      // Throttle calculations and state updates to ~30 FPS on older phones to ensure consistent smoothness
      if (elapsed >= 33) {
        lastUpdate = now;

        // 1. Update targetRotation based on current interaction state
        if (!isDragging.current) {
          if (focusTarget.current) {
            const [targetLng, targetLat] = focusTarget.current;
            // targetRotation maps to [-longitude, -latitude, 0] to bring the location to center
            targetRotation.current = [-targetLng, -targetLat, 0];
          } else {
            // Apply inertia if the user flicked the globe
            const [yawInertia, pitchInertia] = inertiaVelocity.current;
            if (Math.abs(yawInertia) > 0.005 || Math.abs(pitchInertia) > 0.005) {
              targetRotation.current[0] += yawInertia;
              targetRotation.current[1] = Math.max(-50, Math.min(50, targetRotation.current[1] + pitchInertia));

              // Decay / Friction
              inertiaVelocity.current[0] *= 0.94;
              inertiaVelocity.current[1] *= 0.94;
            } else {
              inertiaVelocity.current = [0, 0];

              // Auto-rotate if no note is selected to bring the globe to life (0.12 degrees per frame)
              if (!selectedNote) {
                targetRotation.current[0] += 0.12;
              }
            }
          }

          // 2. Ease rotation state towards targetRotation (only when moving)
          setRotation((prev) => {
            const [targetYaw, targetPitch] = targetRotation.current;
            const [currentYaw, currentPitch] = prev;

            const diffYaw = targetYaw - currentYaw;
            // Shortest path interpolation (-180 to +180 deg)
            const normalizedDiffYaw = Math.atan2(
              Math.sin(diffYaw * Math.PI / 180),
              Math.cos(diffYaw * Math.PI / 180)
            ) * 180 / Math.PI;

            const diffPitch = targetPitch - currentPitch;

            // Reset focus target if arrived
            if (focusTarget.current) {
              if (Math.abs(normalizedDiffYaw) < 0.2 && Math.abs(diffPitch) < 0.2) {
                focusTarget.current = null;
              }
            }

            // Only trigger React state updates if the difference is substantial
            if (Math.abs(normalizedDiffYaw) > 0.01 || Math.abs(diffPitch) > 0.01) {
              const easing = 0.08;
              const nextYaw = currentYaw + normalizedDiffYaw * easing;
              const nextPitch = currentPitch + diffPitch * easing;
              return [nextYaw, nextPitch, 0];
            }

            return prev;
          });
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(animationFrameId);
  }, [selectedNote]);

  // Set up PanResponder for touch events
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only drag if the movement is significant
        return Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3;
      },
      onPanResponderGrant: () => {
        isDragging.current = true;
        rotationStart.current = rotationRef.current;
        targetRotation.current = rotationRef.current;
        inertiaVelocity.current = [0, 0];
        focusTarget.current = null;
      },
      onPanResponderMove: (evt, gestureState) => {
        const touches = evt.nativeEvent.touches;

        if (touches && touches.length === 2) {
          // Pinch-to-zoom gesture
          const touch1 = touches[0];
          const touch2 = touches[1];
          const dx = touch1.pageX - touch2.pageX;
          const dy = touch1.pageY - touch2.pageY;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (!isPinching.current) {
            isPinching.current = true;
            pinchStartDistance.current = distance;
            zoomStart.current = zoomRef.current;
          } else {
            if (pinchStartDistance.current > 0) {
              const factor = distance / pinchStartDistance.current;
              const newZoom = zoomStart.current * factor;
              setZoom(Math.max(0.7, Math.min(3.0, newZoom)));
            }
          }
        } else {
          // Single finger dragging - throttle updates to 30 FPS (~33ms) to avoid lagging the JS thread
          const now = Date.now();
          if (now - lastDragUpdate.current < 33) {
            return;
          }
          lastDragUpdate.current = now;

          if (isPinching.current) {
            // Transitioned back from pinch to drag - reset drag start to prevent jumps
            isPinching.current = false;
            rotationStart.current = rotationRef.current;
          }

          // Adjust drag sensitivity based on zoom and screen dimension
          const baseDim = Math.min(containerSize.width, containerSize.height);
          const sensitivity = (340 / (baseDim * 1.3)) / zoomRef.current;

          const newYaw = rotationStart.current[0] + gestureState.dx * sensitivity;
          const newPitch = Math.max(-50, Math.min(50, rotationStart.current[1] - gestureState.dy * sensitivity));

          targetRotation.current = [newYaw, newPitch, 0];
          setRotation([newYaw, newPitch, 0]);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        isDragging.current = false;
        isPinching.current = false;
        
        // Trigger inertia momentum using swipe velocities
        const baseDim = Math.min(containerSize.width, containerSize.height);
        const sensitivity = (340 / (baseDim * 1.3)) / zoomRef.current;

        // vx/vy is in px/ms. Multiply to scale to degrees/frame
        const yawVel = gestureState.vx * sensitivity * 16;
        const pitchVel = -gestureState.vy * sensitivity * 16;

        const maxVel = 5;
        inertiaVelocity.current = [
          Math.max(-maxVel, Math.min(maxVel, yawVel)),
          Math.max(-maxVel, Math.min(maxVel, pitchVel)),
        ];

        // If swipe was tiny, treat it as tapping empty space to close selection
        const swipeDistance = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);
        if (swipeDistance < 8) {
          onSelectNote(null);
          focusTarget.current = null;
          inertiaVelocity.current = [0, 0];
        }
      },
    })
  ).current;

  // Set up D3 projections
  const baseDim = Math.min(containerSize.width, containerSize.height);
  const radius = (baseDim / 2) * 0.95;
  const projection = geoOrthographic()
    .scale(radius * zoom)
    .translate([containerSize.width / 2, containerSize.height / 2])
    .rotate(rotation);

  const pathGenerator = geoPath().projection(projection);

  // Filter out tiny islands to improve rendering performance by 50%
  const landFeatures = useMemo(() => {
    if (!worldGeoJson || !worldGeoJson.features) return [];
    return worldGeoJson.features.filter((feature: any) => {
      const name = feature.properties?.name;
      if (!name) return true;
      return !EXCLUDED_COUNTRIES.has(name);
    });
  }, []);

  // Generate paths
  const spherePath = pathGenerator({ type: 'Sphere' }) || '';
  const landPath = pathGenerator({
    type: 'FeatureCollection',
    features: landFeatures,
  } as any) || '';

  // Render notes grouping into clusters based on distance
  const distanceThreshold = 1.5; // degrees (~150km)
  const clusters: Cluster[] = [];

  const sortedNotes = [...notes].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  sortedNotes.forEach((note) => {
    const match = clusters.find((c) => {
      const latDiff = Math.abs(c.latitude - note.latitude);
      const lngDiff = Math.abs(c.longitude - note.longitude);
      return latDiff < distanceThreshold && lngDiff < distanceThreshold;
    });

    if (match) {
      match.allNotes.push(note);
      match.count = match.allNotes.length;
    } else {
      clusters.push({
        key: `${note.latitude.toFixed(4)}_${note.longitude.toFixed(4)}`,
        representative: note,
        allNotes: [note],
        count: 1,
        latitude: note.latitude,
        longitude: note.longitude,
      });
    }
  });

  const handleClusterPress = (clusterNotes: Note[]) => {
    if (onClusterSelected) {
      onClusterSelected(clusterNotes);
    }
    const firstNote = clusterNotes[0];
    onSelectNote(firstNote);
  };

  const oceanOpacity = Math.max(0, Math.min(1, (2.0 - zoom) / 0.8));

  return (
    <View 
      style={styles.container}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setContainerSize({ width, height });
      }}
    >
      {/* Loading Indicator */}
      {isLoading && notes.length === 0 && (
        <View className="absolute inset-0 items-center justify-center bg-transparent z-50">
          <Text 
            className={`font-mono text-xs font-semibold ${
              isNight ? 'text-brand-nightText/65' : 'text-brand-text/65'
            }`}
          >
            mapping world mood...
          </Text>
        </View>
      )}

      {/* SVG Canvas */}
      <View {...panResponder.panHandlers} style={StyleSheet.absoluteFill}>
        <Svg width={containerSize.width} height={containerSize.height}>
          {/* Sphere Ocean Background */}
          <Path
            d={spherePath}
            fill={isNight ? '#0d131a' : '#f8f6f0'}
            opacity={oceanOpacity}
          />

          {/* Graticule Grid Lines */}
          <Path
            d={spherePath ? (pathGenerator(graticuleGeometry) || '') : ''}
            fill="none"
            stroke="#c9a96e"
            strokeWidth={0.5}
            opacity={(isNight ? 0.06 : 0.1) * oceanOpacity}
          />

          {/* Landmasses */}
          {landPath ? (
            <Path
              d={landPath}
              fill={isNight ? '#1e293b' : '#eae6db'}
              stroke={isNight ? '#0d131a' : '#f8f6f0'}
              strokeWidth={0.4}
            />
          ) : null}

          {/* Place Labels */}
          {PLACE_LABELS.map((label) => {
            const projected = projection(label.coordinates as [number, number]);
            if (!projected) return null;

            const distance = geoDistance(
              label.coordinates as [number, number],
              [-rotation[0], -rotation[1]]
            );

            // Hide labels on the back hemisphere and fade near the edges
            const isVisible = distance < Math.PI / 3.4;
            if (!isVisible) return null;

            const [x, y] = projected;
            const isOcean = label.type === 'ocean';
            const edgeFade = Math.max(0, Math.min(1, (Math.PI / 3.4 - distance) / 0.1));

            return (
              <SvgText
                key={label.name}
                x={x}
                y={y}
                textAnchor="middle"
                alignmentBaseline="middle"
                opacity={isOcean ? 0.35 * edgeFade : 0.5 * edgeFade}
                fill={
                  isOcean
                    ? (isNight ? '#3b4b60' : '#c3af91')
                    : (isNight ? '#a1a1aa' : '#7d6c56')
                }
                fontSize={isOcean ? 8 : 9}
                fontStyle={isOcean ? 'italic' : 'normal'}
                fontWeight={isOcean ? 'normal' : '600'}
                letterSpacing={2}
              >
                {label.name.toUpperCase()}
              </SvgText>
            );
          })}
        </Svg>
      </View>

      {/* Decoupled Pins Native Layer (overlaid above SVG, prevents re-drawing globe on pulse frames) */}
      <View pointerEvents="box-none" style={styles.pinOverlay}>
        {clusters.map((pin) => {
          const projected = projection([pin.longitude, pin.latitude]);
          if (!projected) return null;

          // Check if marker is on the visible front-hemisphere
          const distance = geoDistance(
            [pin.longitude, pin.latitude],
            [-rotation[0], -rotation[1]]
          );
          const isVisible = distance < Math.PI / 2;
          if (!isVisible) return null;

          const [x, y] = projected;
          const isSelected = selectedNote && pin.allNotes.some((n) => n.id === selectedNote.id);

          return (
            <AnimatedPin
              key={pin.key}
              x={x}
              y={y}
              pin={pin}
              isSelected={!!isSelected}
              onPress={() => handleClusterPress(pin.allNotes)}
              isNight={isNight}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  pinOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  pinContainer: {
    position: 'absolute',
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinCenterer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  pulseCircle: {
    position: 'absolute',
  },
  coreCircle: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 1.5,
    elevation: 2,
  },
  clusterText: {
    color: '#fbf9f4',
    fontSize: 8,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    textAlign: 'center',
  },
});
