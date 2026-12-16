"use strict";

const solarCanvas = document.getElementById("solarCanvas");
const telescopeCanvas = document.getElementById("telescopeCanvas");

const pauseButton = document.getElementById("pauseButton");
const resumeButton = document.getElementById("resumeButton");
const speedSlider = document.getElementById("speedSlider");
const speedValue = document.getElementById("speedValue");

const gl = solarCanvas.getContext("webgl2", {
    antialias: true,
    alpha: false
});

const telescopeCtx = telescopeCanvas.getContext("2d");

if (!gl) {
    alert("WebGL 2 tidak didukung browser.");
    throw new Error("WebGL 2 unavailable.");
}

if (!telescopeCtx) {
    throw new Error("Telescope canvas initialization failed.");
}

let isPaused = false;
let animationSpeed = 1.0;
let accumulatedTime = 0;
let previousFrameTime = 0;

let viewRotation = 0;
let viewTilt = 1.0;
let zoomLevel = 1.0;

let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

const MIN_ZOOM = 0.65;
const MAX_ZOOM = 3.0;

pauseButton.addEventListener("click", () => {
    isPaused = true;
    console.log("Animation paused");
});

resumeButton.addEventListener("click", () => {
    isPaused = false;
    previousFrameTime = 0;
    console.log("Animation resumed");
});

speedSlider.addEventListener("input", () => {
    animationSpeed = Number(speedSlider.value);
    speedValue.textContent = animationSpeed.toFixed(1) + "x";
});

solarCanvas.addEventListener("pointerdown", (event) => {
    isDragging = true;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    solarCanvas.setPointerCapture(event.pointerId);
    solarCanvas.style.cursor = "grabbing";
});

solarCanvas.addEventListener("pointermove", (event) => {
    if (!isDragging) {
        return;
    }

    const deltaX = event.clientX - lastMouseX;
    const deltaY = event.clientY - lastMouseY;

    viewRotation += deltaX * 0.008;

    viewTilt = Math.max(
        0.45,
        Math.min(1.4, viewTilt - deltaY * 0.004)
    );

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
});

function stopDragging() {
    isDragging = false;
    solarCanvas.style.cursor = "grab";
}

solarCanvas.addEventListener("pointerup", stopDragging);
solarCanvas.addEventListener("pointercancel", stopDragging);

solarCanvas.addEventListener("wheel", (event) => {
    event.preventDefault();

    const zoomFactor = event.deltaY < 0 ? 1.12 : 0.89;

    zoomLevel = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, zoomLevel * zoomFactor)
    );
}, { passive: false });

solarCanvas.style.cursor = "grab";

function resetView() {
    viewRotation = 0;
    viewTilt = 1.0;
    zoomLevel = 1.0;
}

window.addEventListener("keydown", (event) => {
    if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
    ) {
        return;
    }

    if (event.key === "+" || event.key === "=") {
        zoomLevel = Math.min(MAX_ZOOM, zoomLevel * 1.15);
    }

    if (event.key === "-" || event.key === "_") {
        zoomLevel = Math.max(MIN_ZOOM, zoomLevel / 1.15);
    }

    if (event.key.toLowerCase() === "r") {
        resetView();
    }
});

const vertexShaderSource = `#version 300 es

out vec2 vUV;

void main() {
    vec2 positions[3] = vec2[](
        vec2(-1.0, -1.0),
        vec2( 3.0, -1.0),
        vec2(-1.0,  3.0)
    );

    vec2 position = positions[gl_VertexID];

    gl_Position = vec4(position, 0.0, 1.0);
    vUV = position * 0.5 + 0.5;
}
`;

const solarFragmentShaderSource = `#version 300 es

precision highp float;

in vec2 vUV;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_rotation;
uniform float u_tilt;
uniform float u_zoom;

float hash(vec2 p) {
    return fract(
        sin(dot(p, vec2(127.1, 311.7)))
        * 43758.5453123
    );
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);

    f = f * f * (3.0 - 2.0 * f);

    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    return mix(
        mix(a, b, f.x),
        mix(c, d, f.x),
        f.y
    );
}

vec3 createStars(vec2 uv) {
    vec2 grid = uv * vec2(150.0, 110.0);
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;

    float randomValue = hash(cell);

    float starSize = mix(
        0.015,
        0.09,
        hash(cell + 12.7)
    );

    float star = 1.0 - smoothstep(
        0.0,
        starSize,
        length(local)
    );

    float brightness = step(0.972, randomValue);

    float twinkle = 0.65
        + 0.35 * sin(u_time * 2.0 + randomValue * 50.0);

    return vec3(0.65, 0.75, 1.0)
        * star
        * brightness
        * twinkle;
}

vec3 createNebula(vec2 p) {
    float n = noise(p * 3.0 + vec2(1.0, 2.0));
    float n2 = noise(p * 5.0);

    float cloud = smoothstep(
        0.35,
        0.85,
        n * 0.7 + n2 * 0.3
    );

    return mix(
        vec3(0.025, 0.025, 0.09),
        vec3(0.10, 0.035, 0.16),
        cloud
    ) * 0.55;
}

float orbitLine(
    vec2 p,
    vec2 center,
    float radius,
    float flatten
) {
    vec2 q = p - center;

    float d = abs(
        length(vec2(q.x, q.y / flatten)) - radius
    );

    return 1.0 - smoothstep(0.0015, 0.004, d);
}

void drawPlanet(
    inout vec3 color,
    vec2 p,
    vec2 center,
    float radius,
    vec3 baseColor,
    float planetType
) {
    vec2 q = (p - center) / radius;
    float d = dot(q, q);

    if (d < 1.0) {
        vec3 normal = normalize(vec3(
            q.x,
            q.y,
            sqrt(max(0.0, 1.0 - d))
        ));

        vec3 lightDirection = normalize(
            vec3(-0.65, 0.55, 0.85)
        );

        float diffuse = max(
            dot(normal, lightDirection),
            0.0
        );

        float ambient = 0.16;
        vec3 surfaceColor = baseColor;

        if (planetType < 0.5) {
            float crater = noise(q * 30.0);
            surfaceColor *= 0.75 + crater * 0.45;
        }
        else if (planetType < 1.5) {
            float clouds = noise(q * 18.0);
            surfaceColor += vec3(0.18, 0.11, 0.025) * clouds;
        }
        else if (planetType < 2.5) {
            float land = noise(q * 8.0);

            float continent = smoothstep(
                0.46,
                0.58,
                land
            );

            surfaceColor = mix(
                vec3(0.025, 0.20, 0.65),
                vec3(0.12, 0.43, 0.16),
                continent
            );

            float ice = smoothstep(
                0.82,
                0.98,
                abs(q.y)
            );

            surfaceColor = mix(
                surfaceColor,
                vec3(0.8, 0.9, 1.0),
                ice * 0.7
            );
        }
        else if (planetType < 3.5) {
            float terrain = noise(q * 20.0);
            surfaceColor *= 0.65 + terrain * 0.65;
        }
        else if (planetType < 4.5) {
            float bands = sin(
                q.y * 45.0 + noise(q * 12.0) * 5.0
            );

            surfaceColor *= 0.78 + bands * 0.16;

            float spot = 1.0 - smoothstep(
                0.0,
                0.13,
                distance(q, vec2(0.25, -0.25))
            );

            surfaceColor = mix(
                surfaceColor,
                vec3(0.72, 0.22, 0.12),
                spot
            );
        }
        else if (planetType < 5.5) {
            float bands = sin(
                q.y * 55.0 + noise(q * 10.0) * 4.0
            );

            surfaceColor *= 0.83 + bands * 0.12;
        }
        else if (planetType < 6.5) {
            float bands = sin(
                q.y * 18.0 + noise(q * 8.0) * 3.0
            );

            surfaceColor *= 0.9 + bands * 0.08;
        }
        else {
            float clouds = noise(q * 14.0);
            surfaceColor *= 0.75 + clouds * 0.35;
        }

        vec3 finalColor = surfaceColor
            * (ambient + diffuse * 0.95);

        float fresnel = pow(1.0 - normal.z, 3.0);

        finalColor += baseColor * fresnel * 0.28;

        vec3 halfVector = normalize(
            lightDirection + vec3(0.0, 0.0, 1.0)
        );

        float specular = pow(
            max(dot(normal, halfVector), 0.0),
            28.0
        );

        finalColor += vec3(0.8, 0.85, 1.0)
            * specular * 0.35;

        color = finalColor;
    }
}

void drawSun(
    inout vec3 color,
    vec2 p,
    vec2 center
) {
    float d = distance(p, center);

    color += vec3(1.0, 0.28, 0.025)
        * exp(-d * 9.0) * 0.55;

    color += vec3(1.0, 0.48, 0.08)
        * exp(-d * 23.0) * 0.8;

    float radius = 0.047;

    if (d < radius) {
        float surface = noise(
            p * 120.0 + u_time * 0.15
        );

        float edge = 1.0 - smoothstep(
            radius * 0.65,
            radius,
            d
        );

        vec3 sunColor = mix(
            vec3(1.0, 0.25, 0.025),
            vec3(1.0, 0.88, 0.35),
            surface
        );

        sunColor += vec3(1.0, 0.45, 0.08) * edge;

        color = sunColor;
    }
}

void drawRing(
    inout vec3 color,
    vec2 p,
    vec2 center,
    float radius,
    float width,
    float flatten,
    vec3 ringColor
) {
    vec2 q = p - center;

    float ringDistance = length(
        vec2(q.x, q.y / flatten)
    );

    float innerRadius = radius;
    float outerRadius = radius + width;

    float ringMask = smoothstep(
        innerRadius,
        innerRadius + 0.003,
        ringDistance
    ) * (
        1.0 - smoothstep(
            outerRadius - 0.003,
            outerRadius,
            ringDistance
        )
    );

    float bands = 0.75
        + 0.25 * sin(ringDistance * 180.0);

    color = mix(
        color,
        ringColor * bands,
        ringMask * 0.85
    );
}

void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;

    float aspect = u_resolution.x / u_resolution.y;

    vec2 p = (uv - 0.5)
        * vec2(aspect, 1.0)
        * 2.0;

    mat2 rotation = mat2(
        cos(u_rotation),
        -sin(u_rotation),
        sin(u_rotation),
        cos(u_rotation)
    );

    p = rotation * p;
    p.y /= u_tilt;
    p *= 1.0 / u_zoom;

    vec3 color = vec3(0.004, 0.006, 0.02);

    color += createNebula(p);
    color += createStars(uv);

    vec2 sunCenter = vec2(-0.38, 0.0);

    float orbit1 = 0.12;
    float orbit2 = 0.19;
    float orbit3 = 0.26;
    float orbit4 = 0.34;
    float orbit5 = 0.50;
    float orbit6 = 0.65;
    float orbit7 = 0.78;
    float orbit8 = 0.92;

    float flatten = 0.58;

    vec3 orbitColor = vec3(0.12, 0.16, 0.25);

    color += orbitColor * orbitLine(p, sunCenter, orbit1, flatten);
    color += orbitColor * orbitLine(p, sunCenter, orbit2, flatten);
    color += orbitColor * orbitLine(p, sunCenter, orbit3, flatten);
    color += orbitColor * orbitLine(p, sunCenter, orbit4, flatten);
    color += orbitColor * orbitLine(p, sunCenter, orbit5, flatten);
    color += orbitColor * orbitLine(p, sunCenter, orbit6, flatten);
    color += orbitColor * orbitLine(p, sunCenter, orbit7, flatten);
    color += orbitColor * orbitLine(p, sunCenter, orbit8, flatten);

    float a1 = u_time * 1.5;
    float a2 = u_time * 1.15;
    float a3 = u_time * 0.95;
    float a4 = u_time * 0.78;
    float a5 = u_time * 0.43;
    float a6 = u_time * 0.32;
    float a7 = u_time * 0.24;
    float a8 = u_time * 0.18;

    vec2 mercury = sunCenter
        + vec2(cos(a1), sin(a1) * flatten) * orbit1;

    vec2 venus = sunCenter
        + vec2(cos(a2), sin(a2) * flatten) * orbit2;

    vec2 earth = sunCenter
        + vec2(cos(a3), sin(a3) * flatten) * orbit3;

    vec2 mars = sunCenter
        + vec2(cos(a4), sin(a4) * flatten) * orbit4;

    vec2 jupiter = sunCenter
        + vec2(cos(a5), sin(a5) * flatten) * orbit5;

    vec2 saturn = sunCenter
        + vec2(cos(a6), sin(a6) * flatten) * orbit6;

    vec2 uranus = sunCenter
        + vec2(cos(a7), sin(a7) * flatten) * orbit7;

    vec2 neptune = sunCenter
        + vec2(cos(a8), sin(a8) * flatten) * orbit8;

    drawRing(
        color, p, uranus,
        0.031, 0.014, 0.35,
        vec3(0.35, 0.55, 0.65)
    );

    drawRing(
        color, p, saturn,
        0.052, 0.050, 0.36,
        vec3(0.72, 0.58, 0.38)
    );

    drawSun(color, p, sunCenter);

    drawPlanet(
        color, p, mercury,
        0.012,
        vec3(0.52, 0.52, 0.55),
        0.0
    );

    drawPlanet(
        color, p, venus,
        0.018,
        vec3(0.85, 0.61, 0.28),
        1.0
    );

    drawPlanet(
        color, p, earth,
        0.022,
        vec3(0.05, 0.35, 0.85),
        2.0
    );

    drawPlanet(
        color, p, mars,
        0.016,
        vec3(0.78, 0.25, 0.12),
        3.0
    );

    drawPlanet(
        color, p, jupiter,
        0.047,
        vec3(0.75, 0.48, 0.29),
        4.0
    );

    drawPlanet(
        color, p, saturn,
        0.038,
        vec3(0.78, 0.65, 0.40),
        5.0
    );

    drawPlanet(
        color, p, uranus,
        0.030,
        vec3(0.35, 0.72, 0.78),
        6.0
    );

    drawPlanet(
        color, p, neptune,
        0.029,
        vec3(0.12, 0.28, 0.85),
        7.0
    );

    fragColor = vec4(color, 1.0);
}
`;

const screenFragmentShaderSource = `#version 300 es

precision highp float;

in vec2 vUV;
out vec4 fragColor;

uniform sampler2D u_texture;

void main() {
    vec3 color = texture(u_texture, vUV).rgb;

    float vignette = 1.0 - smoothstep(
        0.35,
        0.85,
        distance(vUV, vec2(0.5))
    );

    float scanline = 0.97
        + 0.03 * sin(vUV.y * 600.0);

    color *= vignette * scanline;

    fragColor = vec4(color, 1.0);
}
`;

function createShader(type, source) {
    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error("Shader compilation error:\n" + error);
    }

    return shader;
}

function createProgram(vertexSource, fragmentSource) {
    const vertexShader = createShader(
        gl.VERTEX_SHADER,
        vertexSource
    );

    const fragmentShader = createShader(
        gl.FRAGMENT_SHADER,
        fragmentSource
    );

    const program = gl.createProgram();

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const error = gl.getProgramInfoLog(program);
        throw new Error("Program linking error:\n" + error);
    }

    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    return program;
}

const solarProgram = createProgram(
    vertexShaderSource,
    solarFragmentShaderSource
);

const screenProgram = createProgram(
    vertexShaderSource,
    screenFragmentShaderSource
);

const vao = gl.createVertexArray();

gl.bindVertexArray(vao);

const framebuffer = gl.createFramebuffer();

gl.bindFramebuffer(
    gl.FRAMEBUFFER,
    framebuffer
);

const framebufferTexture = gl.createTexture();

gl.bindTexture(
    gl.TEXTURE_2D,
    framebufferTexture
);

gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA8,
    solarCanvas.width,
    solarCanvas.height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    null
);

gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR
);

gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MAG_FILTER,
    gl.LINEAR
);

gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_WRAP_S,
    gl.CLAMP_TO_EDGE
);

gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_WRAP_T,
    gl.CLAMP_TO_EDGE
);

gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    framebufferTexture,
    0
);

const framebufferStatus = gl.checkFramebufferStatus(
    gl.FRAMEBUFFER
);

if (framebufferStatus !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error(
        "Framebuffer incomplete: " + framebufferStatus
    );
}

console.log("Framebuffer successfully created.");

gl.bindFramebuffer(gl.FRAMEBUFFER, null);

const resolutionLocation = gl.getUniformLocation(
    solarProgram,
    "u_resolution"
);

const timeLocation = gl.getUniformLocation(
    solarProgram,
    "u_time"
);

const rotationLocation = gl.getUniformLocation(
    solarProgram,
    "u_rotation"
);

const tiltLocation = gl.getUniformLocation(
    solarProgram,
    "u_tilt"
);

const zoomLocation = gl.getUniformLocation(
    solarProgram,
    "u_zoom"
);

const textureLocation = gl.getUniformLocation(
    screenProgram,
    "u_texture"
);

function render(currentTime) {
    if (previousFrameTime === 0) {
        previousFrameTime = currentTime;
    }

    const deltaTime = Math.min(
        (currentTime - previousFrameTime) / 1000,
        0.05
    );

    previousFrameTime = currentTime;

    if (!isPaused) {
        accumulatedTime += deltaTime * animationSpeed;
    }

    gl.bindFramebuffer(
        gl.FRAMEBUFFER,
        framebuffer
    );

    gl.viewport(
        0,
        0,
        solarCanvas.width,
        solarCanvas.height
    );

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(solarProgram);

    gl.uniform2f(
        resolutionLocation,
        solarCanvas.width,
        solarCanvas.height
    );

    gl.uniform1f(
        timeLocation,
        accumulatedTime
    );

    gl.uniform1f(
        rotationLocation,
        viewRotation
    );

    gl.uniform1f(
        tiltLocation,
        viewTilt
    );

    gl.uniform1f(
        zoomLocation,
        zoomLevel
    );

    gl.bindVertexArray(vao);

    gl.drawArrays(
        gl.TRIANGLES,
        0,
        3
    );

    gl.bindFramebuffer(
        gl.FRAMEBUFFER,
        null
    );

    gl.viewport(
        0,
        0,
        solarCanvas.width,
        solarCanvas.height
    );

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(screenProgram);

    gl.activeTexture(gl.TEXTURE0);

    gl.bindTexture(
        gl.TEXTURE_2D,
        framebufferTexture
    );

    gl.uniform1i(
        textureLocation,
        0
    );

    gl.bindVertexArray(vao);

    gl.drawArrays(
        gl.TRIANGLES,
        0,
        3
    );

    telescopeCtx.clearRect(
        0,
        0,
        telescopeCanvas.width,
        telescopeCanvas.height
    );

    telescopeCtx.drawImage(
        solarCanvas,
        0,
        0,
        telescopeCanvas.width,
        telescopeCanvas.height
    );

    requestAnimationFrame(render);
}

gl.disable(gl.DEPTH_TEST);

requestAnimationFrame(render);

console.log("Solar System Framebuffer S4 is running.");
console.log("WebGL Version:", gl.getParameter(gl.VERSION));
