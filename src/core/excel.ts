import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Mesh3D } from './mesh';
import type { Section } from './triangulate';

/*
 * ExcelSTL-compatible workbook (https://github.com/sasekazu/excelstl):
 *   Sheet1 : vertex coordinates, one vertex per row, no header. 2 columns (x, y) = 2D / extrusion mode,
 *            3 columns (x, y, z) = 3D mode.
 *   Sheet2 : triangle vertex indices, 3 columns, no header, indices are 1-based (row 1 of Sheet1 = vertex 1).
 * Coordinates are written in mm, so choose the "mm" unit in ExcelSTL.
 */

export type ExcelMode = '2d' | '3d';

function colName(i: number): string {
  return String.fromCharCode(65 + i);
}

function sheetXml(rows: number[][]): string {
  const cols = rows[0]?.length ?? 1;
  const body = rows
    .map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => `<c r="${colName(ci)}${ri + 1}"><v>${v}</v></c>`).join('')}</row>`)
    .join('');
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<dimension ref="A1:${colName(cols - 1)}${Math.max(rows.length, 1)}"/>` +
    `<sheetData>${body}</sheetData></worksheet>`
  );
}

export function buildWorkbookSheets(section: Section, mesh: Mesh3D, mode: ExcelMode): { sheet1: number[][]; sheet2: number[][] } {
  if (mode === '2d') {
    return {
      sheet1: section.vertices.map((p) => [p.x, p.y]),
      sheet2: section.triangles.map((t) => t.map((i) => i + 1)),
    };
  }
  return {
    sheet1: mesh.vertices.map((p) => [p.x, p.y, p.z]),
    sheet2: mesh.triangles.map((t) => t.map((i) => i + 1)),
  };
}

export function toXlsx(sheet1: number[][], sheet2: number[][]): Uint8Array {
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '</Types>',
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    ),
    'xl/workbook.xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/><sheet name="Sheet2" sheetId="2" r:id="rId2"/></sheets></workbook>',
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' +
        '</Relationships>',
    ),
    'xl/worksheets/sheet1.xml': strToU8(sheetXml(sheet1)),
    'xl/worksheets/sheet2.xml': strToU8(sheetXml(sheet2)),
  };
  return zipSync(files);
}

export function exportExcel(section: Section, mesh: Mesh3D, mode: ExcelMode): Uint8Array {
  const { sheet1, sheet2 } = buildWorkbookSheets(section, mesh, mode);
  return toXlsx(sheet1, sheet2);
}

/** Reads the two sheets back (used by tests to verify the generated file). */
export function readXlsx(data: Uint8Array): { sheetNames: string[]; sheet1: number[][]; sheet2: number[][] } {
  const files = unzipSync(data);
  const parse = (path: string): number[][] => {
    const xml = strFromU8(files[path]);
    const rows: number[][] = [];
    for (const m of xml.matchAll(/<row [^>]*>(.*?)<\/row>/g)) {
      rows.push([...m[1].matchAll(/<v>([^<]*)<\/v>/g)].map((c) => Number(c[1])));
    }
    return rows;
  };
  const wb = strFromU8(files['xl/workbook.xml']);
  const sheetNames = [...wb.matchAll(/<sheet name="([^"]+)"/g)].map((m) => m[1]);
  return { sheetNames, sheet1: parse('xl/worksheets/sheet1.xml'), sheet2: parse('xl/worksheets/sheet2.xml') };
}
