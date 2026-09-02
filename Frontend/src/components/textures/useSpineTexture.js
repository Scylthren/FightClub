import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { FONT_FAMILY, FONT_FAMILY2 } from "./fonts.js";

export const useSpineTexture = (title, author, fontReady) => {
    const { gl } = useThree();

    return useMemo(() => {
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 1024;
        const context = canvas.getContext("2d");

        context.fillStyle = "#8d5b3d";
        context.fillRect(0, 0, canvas.width, canvas.height);

        context.save();
        context.translate(canvas.width / 2, canvas.height / 2);
        context.rotate(Math.PI / 2);
        //context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "#f5e9d9";

        const titleFont = `70px ${FONT_FAMILY}`;
        const authorFont = `30px ${FONT_FAMILY2}`;
        const separator = "                           ";

        context.font = titleFont;
        const titleWidth = context.measureText(title).width;

        context.font = authorFont;
        const authorWidth = context.measureText(author).width;
        const separatorWidth = context.measureText(separator).width;
        
        const totalWidth = titleWidth + separatorWidth + authorWidth;
        let cursorX = -totalWidth / 2;

        context.textAlign = "left";

        context.font = authorFont;
        context.fillText(author, cursorX, 0);
        cursorX += authorWidth;
        context.fillText(separator, cursorX, 0);
        cursorX += separatorWidth;

        context.font = titleFont;
        context.fillText(title, cursorX, 0);
        cursorX += titleWidth;

        context.restore();
        
        const spineTexture = new THREE.CanvasTexture(canvas);
        spineTexture.colorSpace = THREE.SRGBColorSpace;
        spineTexture.anisotropy = gl.capabilities.getMaxAnisotropy();
        spineTexture.needsUpdate = true;

        return spineTexture;
    }, [gl, title, author, fontReady]);
}
