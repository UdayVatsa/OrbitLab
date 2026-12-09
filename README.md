# OrbitLab

A small orbit simulator that runs in your browser. Drag a few sliders, change the shape of the orbit, and watch a satellite go around the Earth while the numbers on the side keep up.

I didn't want to draw a satellite moving along a path. In OrbitLab the satellite only feels gravity, and the orbit is whatever comes out of that. Change the orbit and the satellite starts again on the new one.

It's still a work in progress, and this README describes how things are right now.

## Try it

**Live demo:** [orbit-lab-eight.vercel.app](https://orbit-lab-eight.vercel.app). Nothing to install.

**Build log:** I'm writing up how it was built as I go, in a three-part series: [Building OrbitLab](https://udayvatsa.github.io/orbitlab-blog/).

To run it yourself, you'll need [Node.js](https://nodejs.org/) installed.

```bash
git clone https://github.com/UdayVatsa/OrbitLab.git
cd OrbitLab/frontend
npm install
npm run dev
```

Then open the address Vite prints in the terminal, usually `http://localhost:5173`. You can zoom and rotate the view with the mouse.

## What you can change

| Control | Range | What it does |
| --- | --- | --- |
| Orbital inclination | 0° to 180° | Tilts the orbit |
| Perigee altitude | 200 to 2000 km | How close the satellite gets to the Earth |
| Eccentricity | 0 to 0.8 | 0 is a circle, higher values stretch it into an ellipse |
| Simulation speed | 600x to 3600x | How fast simulated time runs compared with real time |

There's also a pause button. The panel shows the current altitude, the orbital velocity, the apogee altitude, the real orbital period and the period as you see it at the chosen speed.

## How the physics works

Every physics step works out the pull of gravity on the satellite, then updates its velocity and position. The update uses RK4 (fourth-order Runge-Kutta), which samples the acceleration four times inside a step instead of once, and that keeps the orbit much steadier.

Steps are always 0.5 simulated seconds long, however fast the screen or the speed slider is running. Each frame adds time to an accumulator, and the loop spends it one step at a time. The time added per frame is capped at 0.1 seconds, so one slow frame can't snowball into a frozen page.

The orbit line is drawn separately, from the standard equation for an ellipse. That's why the line updates instantly when you move a slider, and why the satellite is restarted at perigee on the new orbit.

## Architecture, as of now

Everything lives in one component, `frontend/src/App.jsx`. The 3D scene is built once, and the sliders reach into it through refs, so moving a slider never rebuilds the scene.

```mermaid
flowchart TD
    A["Sliders and pause button"] --> B["React state"]
    B --> C["Effects copy values into refs,<br/>or redraw the orbit line"]
    C --> D["Animation loop reads the refs every frame"]
    D --> E["Physics accumulator:<br/>capped frame time x speed"]
    E --> F["RK4 steps of 0.5 s:<br/>gravity gives a new position and velocity"]
    F --> G["Satellite moves in the 3D scene"]
    F --> H["Dashboard values updated every 0.2 s"]
    G --> I["Three.js renders the frame"]
```

```
OrbitLab/
└── frontend/
    ├── public/textures/   Earth texture
    └── src/
        ├── App.jsx        scene, physics loop and controls
        ├── App.css        panel and dashboard styling
        └── main.jsx       entry point
```

This will change as the project grows. Splitting the physics out of `App.jsx` is likely one of the first things to happen.

## Built with

React 19, Three.js and Vite.

## Where it's heading

The long-term goal is to turn OrbitLab from an orbit visualiser into a space mission analysis and simulation tool. That means helping analyse orbital behaviour, compare different trajectories, estimate mission requirements and, eventually, simulate interplanetary missions. I'll build it gradually, with each stage resting on the one before.

These are planned directions, not promises. Some of them, gravity assists and interplanetary trajectories in particular, are big additions that may take a while or change shape along the way.