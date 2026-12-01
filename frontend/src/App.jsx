import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function App() {
  const EARTH_RADIUS_KM = 6371;
  const mountRef = useRef(null);
  const orbitGroupRef = useRef(null);
  const PauseRef = useRef(null);
  const moonSpeedRef = useRef(null);
  const orbitRadiusRef = useRef(1 + (500 / EARTH_RADIUS_KM));  // Points towards the radius of orbit
  const orbitRef = useRef(null); // Points towards the orbit itself


  const [inclination, setInclination] = useState(30);
  const [pause, setPause] = useState(false);
  const [moonSpeed, setMoonSpeed] = useState(3600)
  // const [orbitRadius, setOrbitRadius] = useState(3);  // lets see if they are of any use when altitude comes into play. Remove them, they are of no use
  const [altitude, setAltitude] = useState(500);


  useEffect(() => {

    const width = window.innerWidth;
    const height = window.innerHeight;

    // TODO 1: Create a Three.js scene
    const scene = new THREE.Scene();

    // TODO 2: Create a perspective camera
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(0, 0, 5);


    // TODO 3: Create a WebGL renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true
    });

    renderer.setSize(window.innerWidth, window.innerHeight);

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

    // Creating Moon
    const satelliteGeometry = new THREE.SphereGeometry(0.15, 16, 16);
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
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(5, 3, 5);
    scene.add(light);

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

        const moonAngularSpeed = 0.001243 / (r **(3/2)); 

        angle += moonAngularSpeed * delta * moonSpeedRef.current;
        satellite.position.x = r * Math.cos(angle);
        satellite.position.z = r * Math.sin(angle);
      }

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
    };

  }, []);

  // Implementation of Inclination slider
  useEffect(() => {
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.x = THREE.MathUtils.degToRad(inclination);
    }
  }, [inclination]);

  // Implementation of Pause button
  useEffect(() => {
    PauseRef.current = pause;
  }, [pause])


  // Implementation of Speed slider
  useEffect(() => {
    moonSpeedRef.current = moonSpeed;
  }, [moonSpeed])

  // Trying to implement Orbit Radius changer. (modiying it, due to intro of altitude)
  useEffect(() => {
    const orbitRadius = 1 + (altitude / EARTH_RADIUS_KM);
    orbitRadiusRef.current = orbitRadius;
    if (orbitRef.current) {
      orbitRef.current.scale.setScalar(orbitRadius);
    }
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
          <label>Satellite Speed: {moonSpeed}x</label>

          <input
            type="range"
            min="3600"
            max="7200"
            value={moonSpeed}
            onChange={(e) =>
              setMoonSpeed(Number(e.target.value))
            }
          />
        </div>

        <div>
          <label>Altitude: {altitude}</label>    
          <input
            type="range"
            min="200"
            max="2000"
            value={altitude}
            onChange={(e) => setAltitude(Number(e.target.value))}
          />
        </div>

        <button onClick={() => setPause(prev => !prev)}>
          {pause ? "Resume" : "Pause"}
        </button>
      </div>

      <div className="simulation-view" ref={mountRef} />

    </div>
  );
}

export default App;