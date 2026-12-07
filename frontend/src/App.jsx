import { useEffect, useRef, useState } from 'react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as THREE from 'three';
import './App.css';

function App() {
  // constants
  const EARTH_RADIUS_KM = 6371;
  const EARTH_MU = 398600.4418; // km³/s²  

  const mountRef = useRef(null);            // DOM element, filled on mount
  const orbitGroupRef = useRef(null);       // Three.js object, filled in the effect
  const PauseRef = useRef(false);
  const simulationRef = useRef(3600);
  const orbitRadiusRef = useRef(1 + (500 / EARTH_RADIUS_KM));
  const orbitRef = useRef(null);            // Three.js object, filled in the effect
  const satelliteAngularSpeedRef = useRef(0);
  const semiMajorAxisRef = useRef(500 + EARTH_RADIUS_KM);                   // a = rp / (1 - 0)

  const eccentricityRef = useRef(0);



  const [inclination, setInclination] = useState(30);
  const [pause, setPause] = useState(false);
  const [simulation, setSimulation] = useState(600)
  const [perigeeAltitude, setPerigeeAltitude] = useState(500);
  const [eccentricity, setEccentricity] = useState(0);
  const [currentAltitude, setCurrentAltitude] = useState(perigeeAltitude);


  const orbitRadiusKm = perigeeAltitude + EARTH_RADIUS_KM;


  const semiMajorAxis = orbitRadiusKm / (1 - eccentricity);   //a
  const timePeriod = (2 * Math.PI) * Math.sqrt((semiMajorAxis) ** 3 / EARTH_MU);
  const timePeriodMinutes = timePeriod / 60;
  const simulatedOrbitTime = (timePeriodMinutes / 60) / (simulation / 3600);
  const initialVelocity = Math.sqrt(
    EARTH_MU * (2 / orbitRadiusKm - 1 / semiMajorAxis)
  );

  const apogeeAltitude = ((1 + eccentricity) * semiMajorAxis) - EARTH_RADIUS_KM;

  const [orbitalVelocity, setOrbitalVelocity] = useState(initialVelocity);


  // Position vector
  const positionRef = useRef({
    x: orbitRadiusKm,
    y: 0,
    z: 0
  })

  // Velocity vector
  const velocityRef = useRef({
    x: 0,
    y: 0,
    z: initialVelocity
  })

  // Reusable Function for RK-4
  function calculateAcceleration(position) {
    const r = Math.sqrt(
      position.x ** 2 +
      position.y ** 2 +
      position.z ** 2
    )
    return {
      x: -(EARTH_MU * position.x) / (r ** 3),
      y: -(EARTH_MU * position.y) / (r ** 3),
      z: -(EARTH_MU * position.z) / (r ** 3)
    };
  }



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

    // Setting the initial position as (6371 + 500 = 6871 on +X axis)
    satellite.position.set(
      positionRef.current.x / EARTH_RADIUS_KM,
      positionRef.current.y / EARTH_RADIUS_KM,
      positionRef.current.z / EARTH_RADIUS_KM
    );

    let animationId;
    const clock = new THREE.Clock();
    let angle = 0;
    const earthAngularSpeed = 0.5;
    let lastVelocityUpdate = 0;

    let physicsAccumulator = 0;
    const physicsTimeStep = 0.5;

    function animate() {
      animationId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (!PauseRef.current) {

        sphere.rotation.y += earthAngularSpeed * delta;
        //physicsAccumulator += delta * simulationRef.current;
        physicsAccumulator += Math.min(delta, 0.1) * simulationRef.current;

        const position = positionRef.current;
        const velocity = velocityRef.current;

        while (physicsAccumulator >= physicsTimeStep) {

          // Calculating magnitude of the position vector
          const r = Math.sqrt(position.x ** 2 +
            position.y ** 2 +
            position.z ** 2
          );

          // Semi-Implicit Euler Method
          // // Calculating components of acceleration
          // const ax = -(EARTH_MU * position.x) / (r ** 3);
          // const ay = -(EARTH_MU * position.y) / (r ** 3);
          // const az = -(EARTH_MU * position.z) / (r ** 3);

          // // Updating the components of velocity as Vnew = Vold + a*t

          // velocity.x += ax * physicsTimeStep;
          // velocity.y += ay * physicsTimeStep;
          // velocity.z += az * physicsTimeStep;

          // // Update the position
          // position.x += velocity.x * physicsTimeStep;
          // position.y += velocity.y * physicsTimeStep;
          // position.z += velocity.z * physicsTimeStep;

          const k1 = {
            position: { ...velocity }, // represents rate of change of positon. The properties of velocity variable are copied to position
            velocity: calculateAcceleration(position)   // represents rate of change of velocity
          }

          // Estimating satellite's midpoint position
          // at t = 0.25
          const midPointPosition1 = {
            x: position.x + k1.position.x * 0.25,
            y: position.y + k1.position.y * 0.25,
            z: position.z + k1.position.z * 0.25

          }

          const midPointVelocity1 = {
            x: velocity.x + k1.velocity.x * 0.25,
            y: velocity.y + k1.velocity.y * 0.25,
            z: velocity.z + k1.velocity.z * 0.25

          }


          const k2 = {
            position: { ...midPointVelocity1 }, // represents rate of change of positon. The properties of velocity variable are copied to position
            velocity: calculateAcceleration(midPointPosition1)   // represents rate of change of velocity
          }

          // Estimating satellite's midpoint position
          // at t = 0.25
          const midPointPosition2 = {
            x: position.x + k2.position.x * 0.25,
            y: position.y + k2.position.y * 0.25,
            z: position.z + k2.position.z * 0.25

          }

          const midPointVelocity2 = {
            x: velocity.x + k2.velocity.x * 0.25,
            y: velocity.y + k2.velocity.y * 0.25,
            z: velocity.z + k2.velocity.z * 0.25

          }


          const k3 = {
            position: { ...midPointVelocity2 }, // represents rate of change of positon. The properties of velocity variable are copied to position
            velocity: calculateAcceleration(midPointPosition2)   // represents rate of change of velocity
          }

          // Estimating satellite's position
          // at t = 0.5
          const midPointPosition3 = {
            x: position.x + k3.position.x * 0.5,
            y: position.y + k3.position.y * 0.5,
            z: position.z + k3.position.z * 0.5

          }

          const midPointVelocity3 = {
            x: velocity.x + k3.velocity.x * 0.5,
            y: velocity.y + k3.velocity.y * 0.5,
            z: velocity.z + k3.velocity.z * 0.5

          }

          const k4 = {
            position: { ...midPointVelocity3 }, // represents rate of change of positon. The properties of velocity variable are copied to position
            velocity: calculateAcceleration(midPointPosition3)   // represents rate of change of velocity
          }

          position.x += (physicsTimeStep / 6) * (
            k1.position.x +
            2 * k2.position.x +
            2 * k3.position.x +
            k4.position.x
          );

          position.y += (physicsTimeStep / 6) * (
            k1.position.y +
            2 * k2.position.y +
            2 * k3.position.y +
            k4.position.y
          );

          position.z += (physicsTimeStep / 6) * (
            k1.position.z +
            2 * k2.position.z +
            2 * k3.position.z +
            k4.position.z
          );


          velocity.x += (physicsTimeStep / 6) * (
            k1.velocity.x +
            2 * k2.velocity.x +
            2 * k3.velocity.x +
            k4.velocity.x
          );

          velocity.y += (physicsTimeStep / 6) * (
            k1.velocity.y +
            2 * k2.velocity.y +
            2 * k3.velocity.y +
            k4.velocity.y
          );

          velocity.z += (physicsTimeStep / 6) * (
            k1.velocity.z +
            2 * k2.velocity.z +
            2 * k3.velocity.z +
            k4.velocity.z
          );




          physicsAccumulator -= physicsTimeStep;
        }


        // set the satellite's position
        satellite.position.set(
          position.x / EARTH_RADIUS_KM,
          position.y / EARTH_RADIUS_KM,
          position.z / EARTH_RADIUS_KM
        );

        const r = Math.sqrt(
          position.x ** 2 +
          position.y ** 2 +
          position.z ** 2
        );


        // Update dashboard every 0.2 seconds (5 times a second instead of 60 times per second) 

        const speed = Math.sqrt(
          velocity.x ** 2 +
          velocity.y ** 2 +
          velocity.z ** 2
        );

        const altitude = r - EARTH_RADIUS_KM;

        //Validation
        // const specificOrbitalEnergy = ((speed ** 2) / 2) - (EARTH_MU / r);

        // const hx = (position.y * velocity.z) - (position.z * velocity.y)

        // const hy = (position.z * velocity.x) - (position.x * velocity.z)

        // const hz = (position.x * velocity.y) - (position.y * velocity.x)

        // const h = Math.sqrt(hx ** 2 + hy ** 2 + hz ** 2);




        if (clock.elapsedTime - lastVelocityUpdate >= 0.2) {
          setOrbitalVelocity(speed);
          setCurrentAltitude(altitude);
          lastVelocityUpdate = clock.elapsedTime;

          // Validation

          // console.log("specificOrbitalEnergy: ", specificOrbitalEnergy.toFixed(4));
          // console.log("specific Angular Momentum: ", h.toFixed(4));
        }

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
    simulationRef.current = simulation;
  }, [simulation])




  // Implementation of Elliptical Orbit
  useEffect(() => {
    const points = [];
    semiMajorAxisRef.current = semiMajorAxis;

    eccentricityRef.current = eccentricity;
    for (let i = 0; i <= 100; i++) {

      const angle = (i / 100) * Math.PI * 2;

      const r = (semiMajorAxis * (1 - eccentricity ** 2)) / (1 + (eccentricity * Math.cos(angle)));
      const rEllipse = r / EARTH_RADIUS_KM;

      const x = rEllipse * Math.cos(angle);
      const y = rEllipse * Math.sin(angle);

      points.push(new THREE.Vector3(x, y, 0));
    }

    const newGeometry = new THREE.BufferGeometry().setFromPoints(points);

    if (orbitRef.current) {
      orbitRef.current.geometry.dispose();
      orbitRef.current.geometry = newGeometry;
    }

    orbitRef.current.rotation.x = Math.PI / 2;

    positionRef.current = {
      x: orbitRadiusKm,
      y: 0,
      z: 0
    };

    velocityRef.current = {
      x: 0,
      y: 0,
      z: initialVelocity
    };

    // performing Validation
    const speed = Math.sqrt(
      velocityRef.current.x ** 2 +
      velocityRef.current.y ** 2 +
      velocityRef.current.z ** 2
    );

    const position = Math.sqrt(
      positionRef.current.x ** 2 +
      positionRef.current.y ** 2 +
      positionRef.current.z ** 2
    );

    // Validation

    // const specificOrbitalEnergy = ((speed ** 2) / 2) - (EARTH_MU / position);
    // console.log("specificOrbitalEnergy: ", specificOrbitalEnergy.toFixed(4));


    // const hx = (positionRef.current.y * velocityRef.current.z) - (positionRef.current.z * velocityRef.current.y)

    // const hy = (positionRef.current.z * velocityRef.current.x) - (positionRef.current.x * velocityRef.current.y)

    // const hz = (positionRef.current.x * velocityRef.current.y) - (positionRef.current.y * velocityRef.current.x)

    // const h = Math.sqrt(hx ** 2 + hy ** 2 + hz ** 2);

    // console.log("specific Angular Momentum: ", h.toFixed(4));


  }, [eccentricity, perigeeAltitude])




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

        <div>
          <label>Perigee Altitude: {perigeeAltitude} km</label>
          <input
            type="range"
            min="200"
            max="2000"
            value={perigeeAltitude}
            onChange={(e) => setPerigeeAltitude(Number(e.target.value))}
          />
        </div>

        <div>
          <label>Eccentriciy: {eccentricity}</label>
          <input
            type="range"
            min="0"
            max="0.8"
            step="0.01"
            value={eccentricity}
            onChange={(e) => setEccentricity(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Simulation Speed: {simulation}x</label>

          <input
            type="range"
            min="600"
            max="3600"
            value={simulation}
            onChange={(e) =>
              setSimulation(Number(e.target.value))
            }
          />
        </div>

        <button onClick={() => setPause(prev => !prev)}>
          {pause ? "Resume" : "Pause"}
        </button>

        <div className="telemetry">
          <div className="stat">
            <span className="stat-label">Current Altitude</span>
            <span className="stat-value">{currentAltitude.toFixed(2)} km</span>
          </div>
          <div className="stat">
            <span className="stat-label">Orbital Velocity</span>
            <span className="stat-value">{orbitalVelocity.toFixed(2)} km/s</span>
          </div>
          <div className="stat">
            <span className="stat-label">Apogee Altitude</span>
            <span className="stat-value">{apogeeAltitude.toFixed(2)} km</span>
          </div>
          <div className="stat">
            <span className="stat-label">Orbital Period</span>
            <span className="stat-value">{timePeriodMinutes.toFixed(2)} min</span>
          </div>
          <div className="stat wide">
            <span className="stat-label">Simulated Orbital Period</span>
            <span className="stat-value">{simulatedOrbitTime.toFixed(2)} s</span>
          </div>
        </div>
      </div>

      <div className="simulation-view" ref={mountRef} />

    </div>
  );
}

export default App;