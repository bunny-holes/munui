<!-- @component 사진 탭 배선: PhotoFinder(스톡 사진 찾기)를 Photos 화면에 잇고, 고른 사진의 큰 파일을 받아 PowerPoint에 넣거나 복사한다. 탭을 처음 열 때 인기 사진을 받는다. -->
<script lang="ts">
  import { untrack } from "svelte";
  import {
    base64Of,
    fetchPhoto,
    photoBox,
    photoScale,
    pngOf,
    sizeOf,
    withCredit,
    type Photo,
  } from "#lib/entities/photo/index.js";
  import { tError } from "#lib/shared/i18n/index.js";
  import Photos from "./Photos.view.svelte";
  import { OfficeHost } from "./office-host.svelte.js";
  import { PhotoFinder } from "./photo-finder.svelte.js";

  const finder = new PhotoFinder();
  const office = new OfficeHost();
  let scale = $state<number>(photoScale);
  /** 큰 파일을 받는 중. */
  let loading = $state(false);

  $effect(() => {
    office.connect();
    // 찾는 조건을 지켜보지 않게 한다. 지켜보면 조건이 바뀔 때마다 여기서도 한 번 더 찾는다.
    untrack(() => void finder.load());
  });

  /** 큰 파일. 출처를 꼭 적어야 하는 사진이면 적어서 준다. */
  async function fileOf(photo: Photo): Promise<Blob> {
    const file = await fetchPhoto(photo);
    return photo.credit ? withCredit(file, photo.credit) : file;
  }

  async function insert(photo: Photo | null = finder.picked): Promise<void> {
    if (!photo || loading || office.busy) return;
    // 체험 슬라이드에는 이미 보이는 그림을 얹는다. 제공처의 내려받기 한도를 쓰지 않는다.
    if (office.showPhoto(new URL(photo.preview, location.href).href, scale)) return;
    loading = true;
    office.error = null;
    try {
      const file = await fileOf(photo);
      // 받은 그림의 크기로 잰다. 제공처가 적은 크기는 없거나 반올림한 것일 수 있다.
      await office.insertImage(await base64Of(file), photoBox(await sizeOf(file), scale));
    } catch (error) {
      office.error = tError(error, "photo.fileFailed");
    } finally {
      loading = false;
    }
  }

  async function copy(photo: Photo | null = finder.picked): Promise<void> {
    if (!photo || loading) return;
    loading = true;
    // 누른 순간에 클립보드를 잡아야 해서, 받는 중인 그림을 약속으로 넘긴다.
    await office.copyPng(fileOf(photo).then(pngOf));
    loading = false;
  }
</script>

<Photos
  query={finder.query}
  kind={finder.kind}
  source={finder.source}
  offered={finder.offered}
  sources={finder.sources}
  items={finder.items}
  busy={finder.renewing}
  failure={finder.error}
  selected={finder.picked}
  {scale}
  canInsert={office.canInsert}
  working={loading || office.busy}
  error={office.error}
  copied={office.copied}
  onQuery={finder.search}
  onKind={finder.setKind}
  onSource={finder.setSource}
  onSelect={finder.select}
  onPick={(photo) => void (office.canInsert ? insert(photo) : copy(photo))}
  onMore={() => void finder.more()}
  onRetry={() => void finder.load()}
  onScale={(next) => (scale = next)}
  onInsert={() => void insert()}
  onCopy={() => void copy()}
/>
