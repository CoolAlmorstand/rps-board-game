<script lang="ts">
  import type { IPieceType, ITile } from '@rps/shared';
  import paperBlue from '#lib/assets/paper-blue.png';
  import paperRed from '#lib/assets/paper-red.png';
  import rockBlue from '#lib/assets/rock-blue.png';
  import rockRed from '#lib/assets/rock-red.png';
  import scissorsBlue from '#lib/assets/scissors-blue.png';
  import scissorsRed from '#lib/assets/scissors-red.png';

  interface Props {
    tile: ITile;
    isDark: boolean;
    isSelected?: boolean;
    isLegalMove?: boolean;
    col: number;
    row: number;
    onTileClick?: (tile: ITile) => void;
  }

  let {
    tile,
    isDark,
    isSelected = false,
    isLegalMove = false,
    col,
    row,
    onTileClick = () => {}
  }: Props = $props();

  let isHighlighted = $state(false);

  export function highlightTile(shouldHighlight = true): void {
    isHighlighted = shouldHighlight;
  }

  const PIECE_TEXTURES: Record<'blue' | 'red', Record<IPieceType, string>> = {
    blue: {
      rock: rockBlue,
      paper: paperBlue,
      scissors: scissorsBlue
    },
    red: {
      rock: rockRed,
      paper: paperRed,
      scissors: scissorsRed
    }
  };

  const tileLabel = $derived(
    tile.piece
      ? `${tile.piece.type}${tile.piece.hasPromoted ? ', promoted' : ''}, ${tile.piece.team} team, column ${tile.col + 1}, row ${tile.row + 1}`
      : `Empty tile, column ${tile.col + 1}, row ${tile.row + 1}`
  );
</script>

<button
  type="button"
  onclick={() => onTileClick(tile)}
  aria-label={tileLabel}
  aria-pressed={isSelected}
  data-col={col}
  data-row={row}
  class="relative grid aspect-square place-items-center border outline-none transition-[filter,box-shadow] focus-visible:z-10 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#f6c945] {isDark
    ? 'bg-[#c9bda6]'
    : 'bg-[#f7f1e3]'}"
  class:ring-4={isSelected}
  class:ring-inset={isSelected}
  class:ring-[#f6c945]={isSelected}
>
  {#if isHighlighted}
    <span class="pointer-events-none absolute inset-0 bg-[#f6c945]/45" aria-hidden="true"></span>
  {/if}

  {#if tile.piece}
    <span
      class="size-[92%] bg-cover bg-center shadow-[2px_2px_0_#17130f]"
      style={`background-image: url(${PIECE_TEXTURES[tile.piece.team][tile.piece.type]})`}
      aria-hidden="true"
    ></span>
  {/if}

  {#if isLegalMove}
    {#if tile.piece}
      <span class="pointer-events-none absolute inset-1 border-[3px] border-[#2a9d8f]" aria-hidden="true"></span>
    {:else}
      <span class="pointer-events-none absolute size-3 rounded-full border-2 border-[#17130f] bg-[#2a9d8f]" aria-hidden="true"></span>
    {/if}
  {/if}
</button>
