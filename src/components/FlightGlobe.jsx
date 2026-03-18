import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, useTexture } from '@react-three/drei'
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import { EARTH_RADIUS } from '../lib/geo'

const worldNorth = new THREE.Vector3(0, 1, 0)
const EARTH_TEXTURES = {
  map: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg',
  normal: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_normal_2048.jpg',
  specular: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_specular_2048.jpg',
  clouds: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_clouds_1024.png'
}

function Stars() {
  const points = useMemo(() => {
    const positions = new Float32Array(4500 * 3)

    for (let i = 0; i < 4500; i += 1) {
      const radius = 40 + Math.random() * 80
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = radius * Math.cos(phi)
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }

    return positions
  }, [])

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={points.length / 3} array={points} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#d9ecff" size={0.08} sizeAttenuation transparent opacity={0.9} />
    </points>
  )
}

function Atmosphere() {
  return (
    <mesh>
      <sphereGeometry args={[EARTH_RADIUS * 1.08, 64, 64]} />
      <meshBasicMaterial color="#6dc8ff" transparent opacity={0.08} side={THREE.BackSide} />
    </mesh>
  )
}

function Earth() {
  const [earthTexture, normalTexture, specularTexture, cloudTexture] = useTexture([
    EARTH_TEXTURES.map,
    EARTH_TEXTURES.normal,
    EARTH_TEXTURES.specular,
    EARTH_TEXTURES.clouds
  ])
  const cloudRef = useRef(null)

  useMemo(() => {
    for (const texture of [earthTexture, normalTexture, specularTexture, cloudTexture]) {
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 8
    }
    normalTexture.colorSpace = THREE.NoColorSpace
    specularTexture.colorSpace = THREE.NoColorSpace
  }, [cloudTexture, earthTexture, normalTexture, specularTexture])

  useFrame((_, delta) => {
    if (cloudRef.current) {
      cloudRef.current.rotation.y += delta * 0.015
    }
  })

  return (
    <group>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[EARTH_RADIUS, 128, 128]} />
        <meshStandardMaterial
          map={earthTexture}
          normalMap={normalTexture}
          normalScale={new THREE.Vector2(0.35, 0.35)}
          metalness={0.02}
          roughness={0.96}
          emissive="#0d3154"
          emissiveIntensity={0.08}
        />
      </mesh>
      <mesh ref={cloudRef}>
        <sphereGeometry args={[EARTH_RADIUS * 1.012, 96, 96]} />
        <meshStandardMaterial map={cloudTexture} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <Atmosphere />
    </group>
  )
}

function createPlaneGeometry() {
  const shape = new THREE.Shape()
  shape.moveTo(0, 1.6)
  shape.lineTo(0.18, 0.9)
  shape.lineTo(0.88, 0.42)
  shape.lineTo(0.84, 0.18)
  shape.lineTo(0.22, 0.24)
  shape.lineTo(0.18, -0.48)
  shape.lineTo(0.52, -1.18)
  shape.lineTo(0.26, -1.34)
  shape.lineTo(0, -0.74)
  shape.lineTo(-0.26, -1.34)
  shape.lineTo(-0.52, -1.18)
  shape.lineTo(-0.18, -0.48)
  shape.lineTo(-0.22, 0.24)
  shape.lineTo(-0.84, 0.18)
  shape.lineTo(-0.88, 0.42)
  shape.lineTo(-0.18, 0.9)
  shape.closePath()

  const geometry = new THREE.ShapeGeometry(shape)
  geometry.rotateX(Math.PI / 2)
  geometry.computeVertexNormals()
  return geometry
}

function FlightIcon({ flight, geometry, onSelectFlight }) {
  const meshRef = useRef(null)

  useFrame((state) => {
    if (!meshRef.current) {
      return
    }

    const east = new THREE.Vector3().crossVectors(worldNorth, flight.outwardNormal).normalize()
    if (east.lengthSq() < 0.001) {
      east.set(1, 0, 0)
    }
    const north = new THREE.Vector3().crossVectors(flight.outwardNormal, east).normalize()
    const heading = THREE.MathUtils.degToRad(flight.trueTrack || 0)
    const forward = north.multiplyScalar(Math.cos(heading)).add(east.multiplyScalar(Math.sin(heading))).normalize()
    const right = new THREE.Vector3().crossVectors(forward, flight.outwardNormal).normalize()
    const basis = new THREE.Matrix4().makeBasis(right, flight.outwardNormal, forward)
    const distance = state.camera.position.distanceTo(flight.displayPosition)
    const zoomScale = THREE.MathUtils.clamp(distance * 0.0055, 0.025, 0.08)

    meshRef.current.position.copy(flight.displayPosition)
    meshRef.current.setRotationFromMatrix(basis)
    meshRef.current.scale.setScalar(zoomScale)
  })

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      onClick={(event) => {
        event.stopPropagation()
        onSelectFlight(flight)
      }}
    >
      <meshStandardMaterial
        color={flight.color}
        emissive="#7cc8ff"
        emissiveIntensity={0.42}
        metalness={0.14}
        roughness={0.22}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function FlightMarkers({ flights, onSelectFlight }) {
  const geometry = useMemo(() => createPlaneGeometry(), [])

  return (
    <group>
      {flights.map((flight) => (
        <FlightIcon
          key={flight.id}
          flight={flight}
          geometry={geometry}
          onSelectFlight={onSelectFlight}
        />
      ))}
    </group>
  )
}

function Scene({ flights, onSelectFlight }) {
  const globeRef = useRef(null)

  return (
    <>
      <color attach="background" args={['#030814']} />
      <fog attach="fog" args={['#030814', 18, 85]} />

      <PerspectiveCamera makeDefault position={[0, 8.5, 17]} fov={38} />
      <OrbitControls
        enablePan={false}
        minDistance={9}
        maxDistance={24}
        target={[0, 0, 0]}
      />

      <ambientLight intensity={0.22} color="#9cc4ff" />
      <hemisphereLight intensity={0.38} color="#d8ebff" groundColor="#081019" />
      <directionalLight
        position={[14, 9, 12]}
        intensity={1.35}
        color="#fff4d6"
        castShadow
      />
      <pointLight position={[-12, -6, -10]} intensity={0.12} color="#2e75ff" />

      <Stars />
      <group ref={globeRef}>
        <Earth />
        <FlightMarkers flights={flights} onSelectFlight={onSelectFlight} />
      </group>

      <EffectComposer>
        <Bloom mipmapBlur intensity={0.22} luminanceThreshold={0.5} radius={0.65} />
        <Vignette darkness={0.42} offset={0.28} />
      </EffectComposer>
    </>
  )
}

export function FlightGlobe({ flights, onSelectFlight }) {
  return (
    <div className="canvas-shell">
      <Canvas dpr={[1, 2]} gl={{ antialias: true }} shadows>
        <Scene flights={flights} onSelectFlight={onSelectFlight} />
      </Canvas>
    </div>
  )
}
