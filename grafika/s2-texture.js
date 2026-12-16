"use strict";

function loadTexture(glContext, url, fallbackColor = [200, 200, 200, 255]) {
    const texture = glContext.createTexture();
    glContext.bindTexture(glContext.TEXTURE_2D, texture);

    glContext.texImage2D(
        glContext.TEXTURE_2D, 0, glContext.RGBA, 1, 1, 0,
        glContext.RGBA, glContext.UNSIGNED_BYTE, new Uint8Array(fallbackColor)
    );

    const image = new Image();
    image.onload = () => {
        glContext.bindTexture(glContext.TEXTURE_2D, texture);
        glContext.pixelStorei(glContext.UNPACK_FLIP_Y_WEBGL, true);
        glContext.texImage2D(glContext.TEXTURE_2D, 0, glContext.RGBA, glContext.RGBA, glContext.UNSIGNED_BYTE, image);
        glContext.generateMipmap(glContext.TEXTURE_2D);

        glContext.texParameteri(glContext.TEXTURE_2D, glContext.TEXTURE_MIN_FILTER, glContext.LINEAR_MIPMAP_LINEAR);
        glContext.texParameteri(glContext.TEXTURE_2D, glContext.TEXTURE_MAG_FILTER, glContext.LINEAR);
        glContext.texParameteri(glContext.TEXTURE_2D, glContext.TEXTURE_WRAP_S, glContext.REPEAT);
        glContext.texParameteri(glContext.TEXTURE_2D, glContext.TEXTURE_WRAP_T, glContext.CLAMP_TO_EDGE);
    };
    image.onerror = () => {
        console.warn("Gagal memuat tekstur:", url);
    };
    image.src = url;

    return texture;
}

function loadAllTextures(glContext) {
    return {
        stars:       loadTexture(glContext, "assets/stars.jpg", [5, 8, 18, 255]),
        sun:         loadTexture(glContext, "assets/sun.jpg", [255, 210, 60, 255]),
        mercury:     loadTexture(glContext, "assets/mercury.jpg", [170, 170, 170, 255]),
        venus:       loadTexture(glContext, "assets/venus.jpg", [230, 185, 115, 255]),
        earth:       loadTexture(glContext, "assets/earth.jpg", [45, 125, 245, 255]),
        moon:        loadTexture(glContext, "assets/moon.jpg", [205, 205, 205, 255]),
        mars:        loadTexture(glContext, "assets/mars.jpg", [215, 90, 55, 255]),
        jupiter:     loadTexture(glContext, "assets/jupiter.jpg", [210, 170, 130, 255]),
        saturn:      loadTexture(glContext, "assets/saturn.jpg", [225, 200, 145, 255]),
        saturnRings: loadTexture(glContext, "assets/saturn-rings.png", [210, 190, 155, 180]),
        uranus:      loadTexture(glContext, "assets/uranus.jpg", [130, 210, 230, 255]),
        neptune:     loadTexture(glContext, "assets/neptune.jpg", [60, 100, 225, 255])
    };
}