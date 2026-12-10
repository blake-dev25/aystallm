<script lang="ts">
  import type { AnswerPosition } from '../questions/question-types.ts';
  import { PENCIL_FILL_OVAL, PENCIL_SCRIBBLE_PATHS } from './pencil-scribble-paths.ts';

  let { position }: { position: AnswerPosition } = $props();

  const SCRIBBLE_TILT_DEGREES: Record<AnswerPosition, number> = {
    0: -1.5,
    1: 1,
    2: -0.5,
    3: 1.5
  };

  const componentId = $props.id();
  const graphiteFilterId = `graphite-${componentId}`;
  const scribblePaths = $derived(PENCIL_SCRIBBLE_PATHS[position]);
</script>

<svg
  class="pencil-scribble"
  viewBox="0 0 36 22"
  preserveAspectRatio="none"
  style:transform="rotate({SCRIBBLE_TILT_DEGREES[position]}deg)"
  aria-hidden="true"
>
  <filter id={graphiteFilterId} filterUnits="userSpaceOnUse" x="-4" y="-4" width="44" height="30">
    <feTurbulence
      type="fractalNoise"
      baseFrequency="1.1"
      numOctaves="2"
      seed={position + 1}
      result="graphite-noise"
    />
    <feDisplacementMap
      in="SourceGraphic"
      in2="graphite-noise"
      scale="1"
      xChannelSelector="R"
      yChannelSelector="G"
      result="roughened-stroke"
    />
    <feColorMatrix
      in="graphite-noise"
      type="matrix"
      values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 -1 0 1.6"
      result="graphite-grain"
    />
    <feComposite in="roughened-stroke" in2="graphite-grain" operator="in" />
  </filter>
  <g class="graphite" filter="url(#{graphiteFilterId})">
    <ellipse
      class="graphite-smudge"
      cx={PENCIL_FILL_OVAL.centerX}
      cy={PENCIL_FILL_OVAL.centerY}
      rx={PENCIL_FILL_OVAL.radiusX}
      ry={PENCIL_FILL_OVAL.radiusY}
    />
    <path class="hatching" d={scribblePaths.hatching} />
    <path class="hatching cross-hatching" d={scribblePaths.crossHatching} />
  </g>
</svg>

<style>
  .pencil-scribble {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .graphite {
    opacity: 0.88;
  }

  .graphite-smudge {
    fill: var(--color-pencil);
    opacity: 0.3;
  }

  .hatching {
    fill: none;
    stroke: var(--color-pencil);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.75;
  }

  .cross-hatching {
    stroke-width: 1.4;
    opacity: 0.45;
  }
</style>
