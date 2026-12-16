"use strict";

const mat4 = {
    identity() {
        return new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ]);
    },

    multiply(a, b) {
        const out = new Float32Array(16);
        for (let c = 0; c < 4; c++) {
            for (let r = 0; r < 4; r++) {
                out[c * 4 + r] =
                    a[0 * 4 + r] * b[c * 4 + 0] +
                    a[1 * 4 + r] * b[c * 4 + 1] +
                    a[2 * 4 + r] * b[c * 4 + 2] +
                    a[3 * 4 + r] * b[c * 4 + 3];
            }
        }
        return out;
    },

    perspective(fovRad, aspect, near, far) {
        const f = 1.0 / Math.tan(fovRad / 2);
        const nf = 1.0 / (near - far);
        return new Float32Array([
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (far + near) * nf, -1,
            0, 0, 2 * far * near * nf, 0
        ]);
    },

    lookAt(eye, center, up) {
        let zx = eye[0] - center[0];
        let zy = eye[1] - center[1];
        let zz = eye[2] - center[2];
        let len = Math.hypot(zx, zy, zz) || 1;
        zx /= len; zy /= len; zz /= len;

        let xx = up[1] * zz - up[2] * zy;
        let xy = up[2] * zx - up[0] * zz;
        let xz = up[0] * zy - up[1] * zx;
        len = Math.hypot(xx, xy, xz) || 1;
        xx /= len; xy /= len; xz /= len;

        const yx = zy * xz - zz * xy;
        const yy = zz * xx - zx * xz;
        const yz = zx * xy - zy * xx;

        return new Float32Array([
            xx, yx, zx, 0,
            xy, yy, zy, 0,
            xz, yz, zz, 0,
            -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
            -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
            -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
            1
        ]);
    },

    translation(x, y, z) {
        return new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            x, y, z, 1
        ]);
    },

    rotationY(rad) {
        const c = Math.cos(rad);
        const s = Math.sin(rad);
        return new Float32Array([
            c, 0, -s, 0,
            0, 1,  0, 0,
            s, 0,  c, 0,
            0, 0,  0, 1
        ]);
    },

    scaling(x, y, z) {
        return new Float32Array([
            x, 0, 0, 0,
            0, y, 0, 0,
            0, 0, z, 0,
            0, 0, 0, 1
        ]);
    },

    computeMVP(projection, view, model) {
        return this.multiply(projection, this.multiply(view, model));
    }
};

function setupCamera(canvas) {
    const camera = {
        eye: [0, 9, 22],
        center: [0, 0, 0],
        up: [0, 1, 0],
        fov: Math.PI / 4,
        near: 0.1,
        far: 1000,
        view: mat4.identity(),
        projection: mat4.identity()
    };
    updateCamera(canvas, camera);
    return camera;
}

function updateCamera(canvas, camera) {
    const aspect = canvas.width / (canvas.height || 1);
    camera.view = mat4.lookAt(camera.eye, camera.center, camera.up);
    camera.projection = mat4.perspective(camera.fov, aspect, camera.near, camera.far);
}

function setupDepthTest(glContext) {
    glContext.enable(glContext.DEPTH_TEST);
    glContext.depthFunc(glContext.LESS);
    glContext.clearDepth(1.0);
}

function clearScene(glContext) {
    glContext.clear(glContext.COLOR_BUFFER_BIT | glContext.DEPTH_BUFFER_BIT);
}

function setCameraUniforms(glContext, program, camera, modelMatrix) {
    if (!program._mvpUniforms) {
        program._mvpUniforms = {
            uModel: glContext.getUniformLocation(program, "uModel"),
            uView: glContext.getUniformLocation(program, "uView"),
            uProjection: glContext.getUniformLocation(program, "uProjection")
        };
    }

    const { uModel, uView, uProjection } = program._mvpUniforms;
    glContext.uniformMatrix4fv(uModel, false, modelMatrix);
    glContext.uniformMatrix4fv(uView, false, camera.view);
    glContext.uniformMatrix4fv(uProjection, false, camera.projection);
}