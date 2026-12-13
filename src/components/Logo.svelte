<script lang="ts">
  // The avasave mark: three pastel cards fanned out behind a green bookmark with a heart, on a black rounded square.
  let { size = 30 }: { size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
  <rect width="100" height="100" rx="26" fill="#141414" />
  <rect x="16" y="29" width="31" height="40" rx="7" fill="#cfe0f8" transform="rotate(-22 16 29)" />
  <rect x="53" y="29" width="31" height="40" rx="7" fill="#f6cfdf" transform="rotate(22 84 29)" />
  <rect x="34" y="18" width="32" height="44" rx="7" fill="#f7dcae" />
  <path
    d="M33 35a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v43.6a1.6 1.6 0 0 1-2.5 1.3L50 70.6l-14.5 9.3a1.6 1.6 0 0 1-2.5-1.3z"
    fill="#d6eab0"
  />
  <path
    d="M50 54.6c-5-3.9-8.8-6.9-8.8-10.8 0-2.6 2-4.5 4.4-4.5 1.8 0 3.4 1 4.4 2.6 1-1.6 2.6-2.6 4.4-2.6 2.4 0 4.4 1.9 4.4 4.5 0 3.9-3.8 6.9-8.8 10.8z"
    fill="#141414"
  />
</svg>
