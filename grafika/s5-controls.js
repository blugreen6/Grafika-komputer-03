"use strict";

function setupControls(canvas, camera) {
    const state = {
        baseRadius: 22.0,
        focusTarget: 0 // 0 = Matahari, 1..8 = Merkurius..Neptunus
    };

    function applyOrbit() {
        // Rotasi horizontal (yaw) mengikuti drag mouse
        const yaw = -viewRotation;

        const pitch = Math.max(
            -Math.PI / 2 + 0.08,
            Math.min(Math.PI / 2 - 0.08, 0.42 + (1.0 - viewTilt) * 1.7)
        );

        const radius = state.baseRadius * Math.pow(Math.max(0.1, zoomLevel), -2.1);

        camera.eye[0] = camera.center[0] + radius * Math.cos(pitch) * Math.sin(yaw);
        camera.eye[1] = camera.center[1] + radius * Math.sin(pitch);
        camera.eye[2] = camera.center[2] + radius * Math.cos(pitch) * Math.cos(yaw);

        updateCamera(canvas, camera);
    }

    window.addEventListener("keydown", (event) => {
        if (
            event.target instanceof HTMLInputElement ||
            event.target instanceof HTMLTextAreaElement
        ) {
            return;
        }

        const key = event.key.toLowerCase();

        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
            event.preventDefault();
        }

        if (key === "arrowleft" || key === "a") viewRotation += 0.06;
        if (key === "arrowright" || key === "d") viewRotation -= 0.06;
        if (key === "arrowup" || key === "w") viewTilt = Math.max(0.45, viewTilt - 0.035);
        if (key === "arrowdown" || key === "s") viewTilt = Math.min(1.4, viewTilt + 0.035);

        if (key === " ") {
            isPaused = !isPaused;
            if (!isPaused) previousFrameTime = 0;
        }

        if (key === "r") {
            state.focusTarget = 0;
            camera.center = [0, 0, 0];
            viewRotation = 0;
            viewTilt = 1.0;
            zoomLevel = 1.0;
        }

        // Tekan 0 kembali ke Matahari; tekan 1-8 fokus & otomatis zoom mendekati planet
        if (key === "0") {
            state.focusTarget = 0;
            zoomLevel = 1.0;
        } else if (key >= "1" && key <= "8") {
            state.focusTarget = Number(key);
            zoomLevel = 2.25;
        }

        applyOrbit();
    });

    state.updateOrbit = applyOrbit;
    return state;
}