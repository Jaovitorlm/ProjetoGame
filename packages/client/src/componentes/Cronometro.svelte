<script lang="ts">
  // Cronômetro do turno. O prazo vem do servidor; o relógio do celular pode diferir alguns segundos.
  let { prazo }: { prazo: number | null } = $props();

  let agora = $state(Date.now());

  $effect(() => {
    const id = setInterval(() => (agora = Date.now()), 500);
    return () => clearInterval(id);
  });

  const restante = $derived(prazo ? Math.max(0, Math.ceil((prazo - agora) / 1000)) : null);
  const texto = $derived(
    restante === null ? '' : `${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, '0')}`,
  );
</script>

{#if restante !== null}
  <span class="crono" class:acabando={restante <= 15} aria-label={`Faltam ${restante} segundos no turno`}>⏱ {texto}</span>
{/if}

<style>
  .crono { font-variant-numeric: tabular-nums; font-weight: 700; white-space: nowrap; }
  .acabando { color: #ff8a8a; animation: piscar 1s infinite; }
  @keyframes piscar { 50% { opacity: .45; } }
</style>
