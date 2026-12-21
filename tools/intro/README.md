# Preloader film

`build.py` models the building from the logo paths and renders it in Blender 5.2 (Cycles, Metal); `encode.py` composites and writes `public/intro/*.mp4`.
Working folder is `/tmp/nest-render`. Four passes: `anim` and `shanim`, each also with `PORT=1` for the portrait film. Camera numbers are mirrored in `src/components/intro/Intro.tsx`.
Assets (CC0, polyhaven.com): `kloofendal_48d_partly_cloudy_puresky` 4k HDR, `jacaranda_tree` 1k.
