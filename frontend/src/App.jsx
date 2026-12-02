
import { useEffect, useRef, useState } from 'react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as THREE from 'three';
import './App.css';

function App() {
  // constants
  const EARTH_RADIUS_KM = 6371;
  const EARTH_MU = 398600.4418; // km³/s²  

  const mountRef = useRef(null);
  const orbitGroupRef = useRef(null);
  const PauseRef = useRef(null);
  const satelliteSpeedRef = useRef(null);
  const orbitRadiusRef = useRef(1 + (500 / EARTH_RADIUS_KM));  // Points towards the radius of orbit
  const orbitRef = useRef(null); // Points towards the orbit itself
  const satelliteAngularSpeedRef = useRef(null);



  const [inclination, setInclination] = useState(30);
  const [pause, setPause] = useState(false);
  const [satelliteSpeed, setSatelliteSpeed] = useState(3600)
  // const [orbitRadius, setOrbitRadius] = useState(3);  // lets see if they are of any use when altitude comes into play. Remove them, they are of no use
  const [altitude, setAltitude] = useState(500);
  const orbitRadiusKm = altitude + EARTH_RADIUS_KM;
  const orbitalVelocity = Math.sqrt(EARTH_MU / orbitRadiusKm);
  const timePeriod = (2 * Math.PI * orbitRadiusKm) / orbitalVelocity;
  const timePeriodMinutes = timePeriod / 60;
  const simulatedOrbitTime = (timePeriodMinutes / 60) / (satelliteSpeed / 3600);

  useEffect(() => {

    const width = window.innerWidth;
    const height = window.innerHeight;

    // TODO 1: Create a Three.js scene
    const scene = new THREE.Scene();

    // Create starfield
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = [];

    for (let i = 0; i < 1500; i++) {
      const x = (Math.random() - 0.5) * 200;
      const y = (Math.random() - 0.5) * 200;
      const z = (Math.random() - 0.5) * 200;

      starPositions.push(x, y, z);
    }

    starGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(starPositions, 3)
    );

    const starMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.35
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // TODO 2: Create a perspective camera
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(0, 0, 5);



    // TODO 3: Create a WebGL renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true
    });

    renderer.setSize(window.innerWidth, window.innerHeight);

    //Controlling the camera
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.minDistance = 3;
    controls.maxDistance = 15;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;

    // Create sphere geometry
    const geometry = new THREE.SphereGeometry(1, 32, 32);

    // Create texture from the image imported
    const textureLoader = new THREE.TextureLoader();
    const earthTexture = textureLoader.load(
      '/textures/earth.jpg',
      () => {
        console.log('Earth texture loaded successfully');
        renderer.render(scene, camera);
      },
      undefined,
      (error) => {
        console.error('Texture loading failed:', error);
      }
    );

    // TODO 1: Create a earthTexture MeshStandardMaterial
    const material = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 1,
      metalness: 0
    });


    // TODO 2: Create a mesh using geometry and material
    const sphere = new THREE.Mesh(geometry, material);

    // TODO 3: Add the mesh to the scene
    scene.add(sphere);

    // Earth's atmosphere
    const atmosphereGeometry = new THREE.SphereGeometry(1.04, 32, 32);

    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const atmosphere = new THREE.Mesh(
      atmosphereGeometry,
      atmosphereMaterial
    );

    scene.add(atmosphere);

    // Creating Satellite
    const satelliteGeometry = new THREE.SphereGeometry(0.025, 16, 16);
    const satelliteMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff
    });

    const satellite = new THREE.Mesh(satelliteGeometry, satelliteMaterial);


    // Creating orbit of unit 1 and then scaling it
    const points = [];

    for (let i = 0; i <= 100; i++) {
      const angle = (i / 100) * Math.PI * 2;

      const x = Math.cos(angle);
      const y = Math.sin(angle);

      points.push(new THREE.Vector3(x, y, 0));

    }

    const orbitGeometry = new THREE.BufferGeometry().setFromPoints(points);
    const orbitMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff
    });
    const orbit = new THREE.LineLoop(orbitGeometry, orbitMaterial);
    orbit.rotation.x = Math.PI / 2;
    orbit.scale.setScalar(orbitRadiusRef.current);
    orbitRef.current = orbit;

    // Creating Orbit Group
    const orbitGroup = new THREE.Group();
    orbitGroup.add(orbit);
    orbitGroup.add(satellite);
    orbitGroup.rotation.x = THREE.MathUtils.degToRad(inclination);
    orbitGroupRef.current = orbitGroup;   // added now
    scene.add(orbitGroup);



    // Creating Light
    const light = new THREE.DirectionalLight(0xffffff, 4);
    light.position.set(5, 3, 5);
    scene.add(light);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    // Creating Axis
    const axesHelper = new THREE.AxesHelper(3);
    scene.add(axesHelper);

    let animationId;
    const clock = new THREE.Clock();
    let angle = 0;
    const earthAngularSpeed = 0.5;


    function animate() {
      animationId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (!PauseRef.current) {


        sphere.rotation.y += earthAngularSpeed * delta;
        const r = orbitRadiusRef.current;



        angle += satelliteAngularSpeedRef.current * delta * satelliteSpeedRef.current;
        satellite.position.x = r * Math.cos(angle);
        satellite.position.z = r * Math.sin(angle);
      }
      controls.update();
      renderer.render(scene, camera);
    }

    animate();


    mountRef.current.appendChild(renderer.domElement);

    return () => {
      cancelAnimationFrame(animationId);

      renderer.domElement.remove();
      geometry.dispose();
      material.dispose();
      earthTexture.dispose();
      renderer.dispose();
      satelliteGeometry.dispose();
      satelliteMaterial.dispose();

      orbitGeometry.dispose();
      orbitMaterial.dispose();

      controls.dispose();
    };

  }, []);

  // Implementation of Inclination slider. // hook 2
  useEffect(() => {
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.x = THREE.MathUtils.degToRad(inclination);
    }
  }, [inclination]);

  // Implementation of Pause button.  // hook 3
  useEffect(() => {
    PauseRef.current = pause;
  }, [pause])


  // Implementation of Speed slider.   // hook 4
  useEffect(() => {
    satelliteSpeedRef.current = satelliteSpeed;
  }, [satelliteSpeed])

  // Implementation of Rotation Change and orbit Radius Change
  useEffect(() => {
    // orbit Radius change
    const orbitRadius = 1 + (altitude / EARTH_RADIUS_KM); // It is in three.js units
    orbitRadiusRef.current = orbitRadius;
    if (orbitRef.current) {
      orbitRef.current.scale.setScalar(orbitRadius);
    }
    // Rotation Change
    satelliteAngularSpeedRef.current = orbitalVelocity / orbitRadiusKm;
  }, [altitude])





  // Return JSX of App component
  return (
    <div className="app-container">

      <div className="control-panel">
        <h2>ORBITLAB</h2>

        <div className="control-group">
          <label>Orbital Inclination: {inclination}°</label>

          <input
            type="range"
            min="0"
            max="180"
            value={inclination}
            onChange={(e) =>
              setInclination(Number(e.target.value))
            }
          />
        </div>

        <div className="control-group">
          <label>Simulation Speed: {satelliteSpeed}x</label>

          <input
            type="range"
            min="3600"
            max="7200"
            value={satelliteSpeed}
            onChange={(e) =>
              setSatelliteSpeed(Number(e.target.value))
            }
          />
        </div>

        <div>
          <label>Altitude: {altitude} km</label>
          <input
            type="range"
            min="200"
            max="2000"
            value={altitude}
            onChange={(e) => setAltitude(Number(e.target.value))}
          />
        </div>

        <p>Orbital Velocity: {orbitalVelocity.toFixed(2)} km/s</p>
        <p>Orbital Period: {timePeriodMinutes.toFixed(2)} minutes</p>
        <p>Simulated Orbital Period: {simulatedOrbitTime.toFixed(2)} seconds</p>

        <button onClick={() => setPause(prev => !prev)}>
          {pause ? "Resume" : "Pause"}
        </button>
      </div>

      <div className="simulation-view" ref={mountRef} />

    </div>
  );
}

export default App;
