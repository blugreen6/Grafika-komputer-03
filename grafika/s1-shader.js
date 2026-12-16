"use strict";

const sceneVertexShaderSource = `#version 300 es

in vec3 aPosition;
in vec3 aNormal;
in vec2 aTexCoord;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProjection;

out vec3 vNormal;
out vec2 vTexCoord;
out vec3 vPosition;

void main() {
    vec4 worldPosition = uModel * vec4(aPosition, 1.0);
    gl_Position = uProjection * uView * worldPosition;

    vNormal = normalize(mat3(uModel) * aNormal);
    vTexCoord = aTexCoord;
    vPosition = worldPosition.xyz;
}
`;

const sceneFragmentShaderSource = `#version 300 es

precision highp float;

in vec3 vNormal;
in vec2 vTexCoord;
in vec3 vPosition;

uniform sampler2D uTexture;
uniform bool uUseTexture;
uniform bool uIsEmissive;
uniform vec3 uColor;
uniform vec3 uLightDirection;

out vec4 fragColor;

void main() {
    vec3 baseColor = uColor;

    if (uUseTexture) {
        baseColor = texture(uTexture, vTexCoord).rgb;
    }

    if (uIsEmissive) {
        fragColor = vec4(baseColor, 1.0);
    } else {
        vec3 normal = normalize(vNormal);
        vec3 lightDir = normalize(-uLightDirection);

        float diffuse = max(dot(normal, lightDir), 0.0);
        float ambient = 0.25;
        float lighting = ambient + (0.75 * diffuse);

        fragColor = vec4(baseColor * lighting, 1.0);
    }
}
`;

function compileSceneShader(glContext, type, source) {
    const shader = glContext.createShader(type);
    glContext.shaderSource(shader, source);
    glContext.compileShader(shader);

    if (!glContext.getShaderParameter(shader, glContext.COMPILE_STATUS)) {
        const error = glContext.getShaderInfoLog(shader);
        glContext.deleteShader(shader);
        throw new Error("Scene shader compilation error:\n" + error);
    }
    return shader;
}

function createSceneProgram(glContext) {
    const vs = compileSceneShader(glContext, glContext.VERTEX_SHADER, sceneVertexShaderSource);
    const fs = compileSceneShader(glContext, glContext.FRAGMENT_SHADER, sceneFragmentShaderSource);

    const program = glContext.createProgram();
    glContext.attachShader(program, vs);
    glContext.attachShader(program, fs);
    glContext.linkProgram(program);

    if (!glContext.getProgramParameter(program, glContext.LINK_STATUS)) {
        const error = glContext.getProgramInfoLog(program);
        glContext.deleteProgram(program);
        throw new Error("Scene program linking error:\n" + error);
    }

    glContext.deleteShader(vs);
    glContext.deleteShader(fs);
    return program;
}