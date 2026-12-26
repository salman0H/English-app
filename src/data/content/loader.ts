import { ContentManifestSchema, UnitContentSchema, type ContentManifest, type UnitContent } from '../../types/content';

export async function fetchContentManifest(): Promise<ContentManifest> {
  const res = await fetch('./content/manifest.json');
  if (!res.ok) {
    throw new Error('خطا در دریافت فهرست محتوای آموزشی');
  }
  const raw = await res.json();
  return ContentManifestSchema.parse(raw);
}

export async function fetchUnitContent(unitFile = 'units/unit-10.json'): Promise<UnitContent> {
  const res = await fetch(`./content/${unitFile}`);
  if (!res.ok) {
    throw new Error('خطا در دریافت محتوای درس');
  }
  const raw = await res.json();
  return UnitContentSchema.parse(raw);
}
