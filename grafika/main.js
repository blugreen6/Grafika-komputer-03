"use strict";

function createBufferAttribute(glContext, program, data, attrName, size) {
    const buffer = glContext.createBuffer();
    glContext.bindBuffer(glContext.ARRAY_BUFFER, buffer);
    glContext.bufferData(glContext.ARRAY_BUFFER, data, glContext.STATIC_DRAW);

    const location = glContext.getAttribLocation(program, attrName);
    if (location !== -1) {
        glContext.enableVertexAttribArray(location);
        glContext.vertexAttribPointer(location, size, glContext.FLOAT, false, 0, 0);
    }
}

function createSphereMesh(glContext, program, radius = 1.0, latBands = 32, lonBands = 32) {
    const positions = [], normals = [], texCoords = [], indices = [];

    for (let lat = 0; lat <= latBands; lat++) {
        const theta = (lat * Math.PI) / latBands;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);

        for (let lon = 0; lon <= lonBands; lon++) {
            const phi = (lon * 2 * Math.PI) / lonBands;
            const x = Math.cos(phi) * sinTheta;
            const y = cosTheta;
            const z = Math.sin(phi) * sinTheta;

            normals.push(x, y, z);
            texCoords.push(1 - lon / lonBands, 1 - lat / latBands);
            positions.push(radius * x, radius * y, radius * z);
        }
    }

    for (let lat = 0; lat < latBands; lat++) {
        for (let lon = 0; lon < lonBands; lon++) {
            const first = lat * (lonBands + 1) + lon;
            const second = first + lonBands + 1;
            indices.push(first, second, first + 1, second, second + 1, first + 1);
        }
    }

    const meshVao = glContext.createVertexArray();
    glContext.bindVertexArray(meshVao);

    createBufferAttribute(glContext, program, new Float32Array(positions), "aPosition", 3);
    createBufferAttribute(glContext, program, new Float32Array(normals), "aNormal", 3);
    createBufferAttribute(glContext, program, new Float32Array(texCoords), "aTexCoord", 2);

    const ebo = glContext.createBuffer();
    glContext.bindBuffer(glContext.ELEMENT_ARRAY_BUFFER, ebo);
    glContext.bufferData(glContext.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), glContext.STATIC_DRAW);

    glContext.bindVertexArray(null);
    return { vao: meshVao, count: indices.length };
}

function createRingMesh(glContext, program, innerRadius = 1.4, outerRadius = 2.4, segments = 64) {
    const positions = [], normals = [], texCoords = [], indices = [];
    const tilt = 0.35;

    for (let i = 0; i <= segments; i++) {
        const angle = (i * 2 * Math.PI) / segments;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);

        positions.push(
            cosA * innerRadius * Math.cos(tilt), cosA * innerRadius * Math.sin(tilt), sinA * innerRadius,
            cosA * outerRadius * Math.cos(tilt), cosA * outerRadius * Math.sin(tilt), sinA * outerRadius
        );
        normals.push(-Math.sin(tilt), Math.cos(tilt), 0, -Math.sin(tilt), Math.cos(tilt), 0);
        texCoords.push(0.0, i / segments, 1.0, i / segments);
    }

    for (let i = 0; i < segments; i++) {
        const p0 = i * 2;
        indices.push(p0, p0 + 1, p0 + 2, p0 + 1, p0 + 3, p0 + 2);
    }

    const meshVao = glContext.createVertexArray();
    glContext.bindVertexArray(meshVao);

    createBufferAttribute(glContext, program, new Float32Array(positions), "aPosition", 3);
    createBufferAttribute(glContext, program, new Float32Array(normals), "aNormal", 3);
    createBufferAttribute(glContext, program, new Float32Array(texCoords), "aTexCoord", 2);

    const ebo = glContext.createBuffer();
    glContext.bindBuffer(glContext.ELEMENT_ARRAY_BUFFER, ebo);
    glContext.bufferData(glContext.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), glContext.STATIC_DRAW);

    glContext.bindVertexArray(null);
    return { vao: meshVao, count: indices.length };
}

function createOrbitMesh(glContext, program, radius, segments = 96) {
    const positions = [], normals = [], texCoords = [];

    for (let i = 0; i < segments; i++) {
        const angle = (i * 2 * Math.PI) / segments;
        positions.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
        normals.push(0, 1, 0);
        texCoords.push(0, 0);
    }

    const meshVao = glContext.createVertexArray();
    glContext.bindVertexArray(meshVao);

    createBufferAttribute(glContext, program, new Float32Array(positions), "aPosition", 3);
    createBufferAttribute(glContext, program, new Float32Array(normals), "aNormal", 3);
    createBufferAttribute(glContext, program, new Float32Array(texCoords), "aTexCoord", 2);

    glContext.bindVertexArray(null);
    return { vao: meshVao, count: segments };
}

const PLANETS = [
    { name: "Mercury", texKey: "mercury", radius: 0.24, orbitRadius: 2.8,  orbitSpeed: 1.60, rotSpeed: 0.6,  startAngle: 0.4 },
    { name: "Venus",   texKey: "venus",   radius: 0.36, orbitRadius: 4.0,  orbitSpeed: 1.18, rotSpeed: -0.4, startAngle: 2.1 },
    { name: "Earth",   texKey: "earth",   radius: 0.40, orbitRadius: 5.4,  orbitSpeed: 1.00, rotSpeed: 2.0,  startAngle: 1.0, hasMoon: true },
    { name: "Mars",    texKey: "mars",    radius: 0.30, orbitRadius: 6.8,  orbitSpeed: 0.80, rotSpeed: 1.9,  startAngle: 4.2 },
    { name: "Jupiter", texKey: "jupiter", radius: 0.85, orbitRadius: 8.8,  orbitSpeed: 0.45, rotSpeed: 3.4,  startAngle: 3.0 },
    { name: "Saturn",  texKey: "saturn",  radius: 0.72, orbitRadius: 11.2, orbitSpeed: 0.34, rotSpeed: 3.0,  startAngle: 5.1, hasRings: true },
    { name: "Uranus",  texKey: "uranus",  radius: 0.52, orbitRadius: 13.4, orbitSpeed: 0.24, rotSpeed: 2.3,  startAngle: 0.8 },
    { name: "Neptune", texKey: "neptune", radius: 0.50, orbitRadius: 15.4, orbitSpeed: 0.19, rotSpeed: 2.2,  startAngle: 3.7 }
];

// Pasang depth renderbuffer ke framebuffer milik framebuffer.js agar DEPTH_TEST 3D aktif
const depthRenderbuffer = gl.createRenderbuffer();
gl.bindRenderbuffer(gl.RENDERBUFFER, depthRenderbuffer);
gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, solarCanvas.width, solarCanvas.height);

gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRenderbuffer);
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

// Inisialisasi S1, S2, S3, S5 memakai gl dan solarCanvas dari framebuffer.js
const sceneProgram = createSceneProgram(gl);
const camera = setupCamera(solarCanvas);
const controls = setupControls(solarCanvas, camera);
const textures = loadAllTextures(gl);

const sphereMesh = createSphereMesh(gl, sceneProgram, 1.0, 36, 36);
const saturnRingMesh = createRingMesh(gl, sceneProgram, 1.45, 2.50, 64);
const orbitMeshes = PLANETS.map((planet) => createOrbitMesh(gl, sceneProgram, planet.orbitRadius));

const sceneUniforms = {
    uTexture: gl.getUniformLocation(sceneProgram, "uTexture"),
    uUseTexture: gl.getUniformLocation(sceneProgram, "uUseTexture"),
    uIsEmissive: gl.getUniformLocation(sceneProgram, "uIsEmissive"),
    uColor: gl.getUniformLocation(sceneProgram, "uColor"),
    uLightDirection: gl.getUniformLocation(sceneProgram, "uLightDirection")
};

let lastRenderedFrameTime = -1;

// Mengambil alih loop render() agar Pass 1 merender 3D ke framebuffer milik S4
render = function(currentTime) {
    if (currentTime === lastRenderedFrameTime) return;
    lastRenderedFrameTime = currentTime;

    if (previousFrameTime === 0) {
        previousFrameTime = currentTime;
    }

    const deltaTime = Math.min((currentTime - previousFrameTime) / 1000, 0.05);
    previousFrameTime = currentTime;

    if (!isPaused) {
        accumulatedTime += deltaTime * 0.6 * animationSpeed;
    }

    const planetPositions = PLANETS.map((planet) => {
        const angle = planet.startAngle + accumulatedTime * planet.orbitSpeed;
        return [
            Math.cos(angle) * planet.orbitRadius,
            0,
            Math.sin(angle) * planet.orbitRadius
        ];
    });

    if (controls.focusTarget === 0) {
        camera.center = [0, 0, 0];
    } else if (planetPositions[controls.focusTarget - 1]) {
        camera.center = [...planetPositions[controls.focusTarget - 1]];
    }
    controls.updateOrbit();

    // ==========================================
    // PASS 1: Render Adegan 3D ke framebuffer (S4)
    // ==========================================
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, solarCanvas.width, solarCanvas.height);

    setupDepthTest(gl);
    gl.clearColor(0.01, 0.02, 0.05, 1.0);
    clearScene(gl);

    gl.useProgram(sceneProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(sceneUniforms.uTexture, 0);

    // 1. Latar Bintang
    gl.depthMask(false);
    gl.bindVertexArray(sphereMesh.vao);
    gl.bindTexture(gl.TEXTURE_2D, textures.stars);
    gl.uniform1i(sceneUniforms.uUseTexture, 1);
    gl.uniform1i(sceneUniforms.uIsEmissive, 1);
    const skyModel = mat4.multiply(
        mat4.translation(camera.eye[0], camera.eye[1], camera.eye[2]),
        mat4.scaling(200, 200, 200)
    );
    setCameraUniforms(gl, sceneProgram, camera, skyModel);
    gl.drawElements(gl.TRIANGLES, sphereMesh.count, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(true);

    // 2. Matahari
    gl.bindTexture(gl.TEXTURE_2D, textures.sun);
    gl.uniform1i(sceneUniforms.uUseTexture, 1);
    gl.uniform1i(sceneUniforms.uIsEmissive, 1);
    const sunModel = mat4.multiply(
        mat4.rotationY(accumulatedTime * 0.25),
        mat4.scaling(1.4, 1.4, 1.4)
    );
    setCameraUniforms(gl, sceneProgram, camera, sunModel);
    gl.drawElements(gl.TRIANGLES, sphereMesh.count, gl.UNSIGNED_SHORT, 0);

    // 3. Garis Orbit
    gl.uniform1i(sceneUniforms.uUseTexture, 0);
    gl.uniform1i(sceneUniforms.uIsEmissive, 1);
    gl.uniform3fv(sceneUniforms.uColor, [0.22, 0.28, 0.42]);
    for (const orbit of orbitMeshes) {
        gl.bindVertexArray(orbit.vao);
        setCameraUniforms(gl, sceneProgram, camera, mat4.identity());
        gl.drawArrays(gl.LINE_LOOP, 0, orbit.count);
    }

    // 4. 8 Planet, Bulan, dan Cincin Saturnus
    gl.uniform1i(sceneUniforms.uUseTexture, 1);
    gl.uniform1i(sceneUniforms.uIsEmissive, 0);

    PLANETS.forEach((planet, idx) => {
        const [px, py, pz] = planetPositions[idx];

        gl.uniform3fv(sceneUniforms.uLightDirection, [px, py, pz]);
        gl.bindVertexArray(sphereMesh.vao);
        gl.bindTexture(gl.TEXTURE_2D, textures[planet.texKey]);

        const planetModel = mat4.multiply(
            mat4.translation(px, py, pz),
            mat4.multiply(
                mat4.rotationY(accumulatedTime * planet.rotSpeed),
                mat4.scaling(planet.radius, planet.radius, planet.radius)
            )
        );
        setCameraUniforms(gl, sceneProgram, camera, planetModel);
        gl.drawElements(gl.TRIANGLES, sphereMesh.count, gl.UNSIGNED_SHORT, 0);

        if (planet.hasMoon) {
            const moonAngle = accumulatedTime * 4.5;
            const mx = px + Math.cos(moonAngle) * 0.78;
            const mz = pz + Math.sin(moonAngle) * 0.78;

            gl.uniform3fv(sceneUniforms.uLightDirection, [mx, 0, mz]);
            gl.bindTexture(gl.TEXTURE_2D, textures.moon);

            const moonModel = mat4.multiply(
                mat4.translation(mx, 0, mz),
                mat4.multiply(
                    mat4.rotationY(moonAngle),
                    mat4.scaling(0.11, 0.11, 0.11)
                )
            );
            setCameraUniforms(gl, sceneProgram, camera, moonModel);
            gl.drawElements(gl.TRIANGLES, sphereMesh.count, gl.UNSIGNED_SHORT, 0);
        }

        if (planet.hasRings) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

            gl.bindVertexArray(saturnRingMesh.vao);
            gl.bindTexture(gl.TEXTURE_2D, textures.saturnRings);

            const ringModel = mat4.multiply(
                mat4.translation(px, py, pz),
                mat4.scaling(planet.radius, planet.radius, planet.radius)
            );
            setCameraUniforms(gl, sceneProgram, camera, ringModel);
            gl.drawElements(gl.TRIANGLES, saturnRingMesh.count, gl.UNSIGNED_SHORT, 0);

            gl.disable(gl.BLEND);
        }
    });

    // ==========================================
    // PASS 2: Post-processing ke layar & teleskop (S4)
    // ==========================================
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, solarCanvas.width, solarCanvas.height);
    gl.disable(gl.DEPTH_TEST);

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(screenProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, framebufferTexture);
    gl.uniform1i(textureLocation, 0);

    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Tampilan zoom bagian tengah ke telescopeCanvas
    const cropW = solarCanvas.width * 0.35;
    const cropH = solarCanvas.height * 0.35;
    const sx = (solarCanvas.width - cropW) * 0.5;
    const sy = (solarCanvas.height - cropH) * 0.5;

    telescopeCtx.clearRect(0, 0, telescopeCanvas.width, telescopeCanvas.height);
    telescopeCtx.drawImage(
        solarCanvas,
        sx, sy, cropW, cropH,
        0, 0, telescopeCanvas.width, telescopeCanvas.height
    );

    requestAnimationFrame(render);
};