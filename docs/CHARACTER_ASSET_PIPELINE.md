# Character artwork integration

Atom now uses **static image assets** for character presentation. SVG character composition and procedural character rendering are not part of the active UI.

## Current behavior

- Character portraits render through `src/components/CharacterAssetCanvas.tsx`, which is now a presentation wrapper for a single ordinary image URL.
- The component accepts an optional `imageSrc` prop. When no image is supplied, it renders a neutral artwork slot instead of attempting to generate or compose art.
- Character Studio and the compact character portraits share the same image slot component.
- Scene artwork uses `src/components/JianghuArtwork.tsx`. It accepts optional static scene-image paths through the `sceneImages` map.
- No SVG renderer, SVG layer registry, Canvas painter, or AI image service is required by the presentation layer.

## Supplying character images later

1. Add the final image files under `public/assets/characters/`.
2. Use WebP, PNG, or JPEG. Keep each portrait as one flattened image.
3. Pass the public path to the portrait component through `imageSrc`.
4. Use `object-fit: cover` and tune `object-position` for the portrait crop.
5. Keep the full-body image and half-body portrait as separate image files if their framing differs.

The save model continues to preserve existing appearance IDs for backward compatibility. Those IDs no longer drive image generation or SVG composition.

## Supplying scene images later

Place scene images under `public/assets/scenes/` and add their paths to the `sceneImages` map in `JianghuArtwork.tsx`. The component has a CSS-only fallback while no image exists.

## Archived source files

Previously uploaded SVG source artwork may remain in the repository as reference material, but it is not loaded or rendered by the application. Do not add new SVG-based character art or restore the previous SVG compositor.
