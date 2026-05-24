import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, ChevronRight, Play, Pause, RotateCcw,
  Binary, GitBranch, Box, Globe, Cpu, FileText, Database,
  Sigma, Move3d, Info, Zap, Code2, Eye, BookOpen,
} from "lucide-react";

/* ============================================================================
   ANATOMY OF A CAD FILE — INTERACTIVE MODULE
   จากบิตดิบ → เวกเตอร์พร้อมใช้กับ AI · Bilingual TH / EN · single-file artifact
   ========================================================================== */

const CAT = {
  meta:   { color: "#facc15", glow: "rgba(250,204,21,.55)" },
  handle: { color: "#22d3ee", glow: "rgba(34,211,238,.55)" },
  geom:   { color: "#ec4899", glow: "rgba(236,72,153,.55)" },
  matrix: { color: "#fb923c", glow: "rgba(251,146,60,.55)" },
  struct: { color: "#94a3b8", glow: "rgba(148,163,184,.40)" },
  crc:    { color: "#a78bfa", glow: "rgba(167,139,250,.55)" },
};

const I18N = {
  th: {
    appTitle: "กายวิภาคของไฟล์ CAD", appSubtitle: "จากบิตดิบ สู่เวกเตอร์พร้อมใช้กับ AI",
    langBtn: "EN", sceneLabel: "ฉาก", stepLabel: "ขั้น",
    play: "เล่นอัตโนมัติ", pause: "หยุด", reset: "เริ่มใหม่", next: "ถัดไป", prev: "ก่อนหน้า",
    paneHex: "ข้อมูลดิบ", paneRender: "การเรนเดอร์เรขาคณิต", paneInfo: "คำอธิบาย",
    viewRaw: "ข้อมูลดิบ", viewTree: "ผังตรรกะ", viewGeom: "เรขาคณิต",
    legendTitle: "รหัสสี",
    legend: { meta: "Metadata / Header", handle: "Handle / Pointer", geom: "เรขาคณิต (IEEE 754)", matrix: "เมทริกซ์แปลงพิกัด", struct: "โครงสร้าง", crc: "Checksum / CRC" },
    offset: "ตำแหน่ง", value: "ค่า",
    hoverHint: "เลื่อนเมาส์บนไบต์เพื่อดูรายละเอียด", primer: "พื้นฐานที่ควรรู้",
    keyTakeaway: "ประเด็นสำคัญ", autoOn: "โหมดอัตโนมัติ",
  },
  en: {
    appTitle: "Anatomy of a CAD File", appSubtitle: "From raw bits to AI-ready feature vectors",
    langBtn: "ไทย", sceneLabel: "Scene", stepLabel: "Step",
    play: "Auto-play", pause: "Pause", reset: "Reset", next: "Next", prev: "Back",
    paneHex: "Raw Data", paneRender: "Geometry Rendering", paneInfo: "Explanation",
    viewRaw: "Raw Data", viewTree: "Logical Tree", viewGeom: "Geometry",
    legendTitle: "Color Coding",
    legend: { meta: "Metadata / Header", handle: "Handle / Pointer", geom: "Pure Geometry (IEEE 754)", matrix: "Transformation Matrix", struct: "Structure", crc: "Checksum / CRC" },
    offset: "Offset", value: "Value",
    hoverHint: "Hover over bytes to inspect", primer: "Primer / Basics",
    keyTakeaway: "Key Takeaway", autoOn: "Auto-play active",
  },
};

const B = (hex, cat, type, val) => ({ hex, cat, type, val });
const TT = (th, en) => ({ th, en });

/* ============================================================================
   SCENE DATA
   ========================================================================== */
const SCENES = [
  {
    id: 1, icon: FileText,
    title: TT("ระบบนิเวศไฟล์ CAD", "The CAD File Ecosystem"),
    sub: TT("DXF · DWG · STEP", "DXF · DWG · STEP"),
    primer: TT(
      "ไฟล์ CAD เก็บ \"รูปทรงเรขาคณิต\" ไม่ใช่ \"ภาพพิกเซล\" เหมือน JPG/PNG จึงเป็นข้อมูลแบบเวกเตอร์ที่ขยายได้ไม่เสียความคมชัด แต่ละนามสกุลเลือกวิธีจัดเก็บต่างกัน ทำให้ขนาดไฟล์และความสามารถต่างกันมาก",
      "A CAD file stores geometry (shapes), not pixels like JPG/PNG. It is vector data: infinitely scalable. Each extension chooses a different storage strategy, leading to very different sizes and capabilities."
    ),
    steps: [
      {
        title: TT("ชิ้นงานเดียว 3 นามสกุล", "One part, three formats"),
        body: TT("วงกลม + เส้นตรงชิ้นเดียวกัน เมื่อบันทึกเป็น 3 รูปแบบ จะได้ขนาดและโครงสร้างไบต์ต่างกัน DXF เป็นข้อความอ่านได้แต่ใหญ่ที่สุด, DWG เป็นไบนารีบีบอัด, STEP เก็บโทโพโลยี 3 มิติแบบ B-Rep", "The same circle + line saved three ways yields very different sizes. DXF is readable ASCII but largest; DWG is compressed binary; STEP stores 3D B-Rep topology."),
        render: "ecosystem",
        takeaway: TT("เลือกฟอร์แมตตามงาน: DXF = แลกเปลี่ยน/อ่านง่าย, DWG = ทำงานจริงใน AutoCAD, STEP = ส่งต่อโมเดล 3 มิติข้ามโปรแกรม", "Pick by purpose: DXF = interchange, DWG = native AutoCAD, STEP = cross-tool 3D exchange."),
      },
      {
        title: TT("รอยเท้าไบต์ (Byte Footprint)", "The byte footprint"),
        body: TT("DXF ใช้ ~1.8 KB เพราะเขียนคีย์/ค่าเป็นข้อความซ้ำ ๆ; DWG ~0.4 KB เพราะบีบอัดและใช้พอยน์เตอร์; STEP ~1.1 KB เพราะต้องนิยามพื้นผิว/ขอบ/จุดยอดแม้กับงาน 2 มิติ", "DXF ≈ 1.8 KB (repeated text); DWG ≈ 0.4 KB (compressed + pointers); STEP ≈ 1.1 KB (must define faces/edges/vertices even for 2D)."),
        render: "ecosystem_bars",
        takeaway: TT("ข้อความอ่านง่าย = ไฟล์ใหญ่; ไบนารี = เล็กแต่ต้องมีโปรแกรมถอดรหัส นี่คือการแลกเปลี่ยนพื้นฐานของทุกฟอร์แมต", "Readable text = bigger; binary = smaller but needs a decoder. This trade-off underlies every format."),
      },
    ],
  },
  {
    id: 2, icon: Code2,
    title: TT("กายวิภาคของ DXF", "Anatomy of DXF"),
    sub: TT("Group Codes & Entities", "Group Codes & Entities"),
    primer: TT(
      "DXF เก็บข้อมูลเป็นคู่ \"Group Code / Value\" สลับบรรทัด บรรทัดแรกคือ 'รหัสกลุ่ม' บอกความหมาย บรรทัดถัดมาคือ 'ค่า' เช่น 0=ชนิดเอนทิตี, 8=เลเยอร์, 10/20=พิกัด X/Y",
      "DXF stores data as alternating Group-Code / Value lines. The first is the 'group code' (meaning); the next is the value. e.g. 0 = entity type, 8 = layer, 10/20 = X/Y."
    ),
    steps: [
      { title: TT("พบเอนทิตี LINE", "Encounter a LINE entity"), body: TT("รหัส 0 ตามด้วยค่า LINE ประกาศจุดเริ่มของเอนทิตีเส้นตรง parser จะเริ่มเก็บคุณสมบัติจนกว่าจะเจอรหัส 0 ตัวถัดไป", "Code 0 followed by LINE declares a line entity. The parser collects properties until the next code 0."), render: "dxf_line_0", dxf: [["0","LINE","meta"],["8","WALLS","meta"]], takeaway: TT("รหัส 0 = ตัวแบ่งเอนทิตี เป็นหัวใจของการ parse DXF", "Code 0 is the entity delimiter — the heart of DXF parsing.") },
      { title: TT("จุดเริ่มต้น (10, 20)", "Start point (10, 20)"), body: TT("รหัส 10 = พิกัด X เริ่มต้น, รหัส 20 = พิกัด Y เริ่มต้น ค่าเป็นเลขทศนิยมในหน่วยของแบบ (มักเป็น มม.)", "Code 10 = start X, code 20 = start Y — decimals in drawing units (often mm)."), render: "dxf_line_start", dxf: [["10","10.0","geom"],["20","20.0","geom"]], takeaway: TT("พิกัดถูกเก็บเป็นข้อความ จึงอ่านได้แต่กินที่", "Coordinates stored as text — readable but space-hungry.") },
      { title: TT("จุดปลาย (11, 21)", "End point (11, 21)"), body: TT("รหัส 11 = พิกัด X ปลาย, รหัส 21 = พิกัด Y ปลาย เมื่อครบ parser จะวาดเส้นจาก (10,20) ไป (11,21)", "Code 11 = end X, code 21 = end Y. With all four, the parser draws a line from (10,20) to (11,21)."), render: "dxf_line_full", dxf: [["11","90.0","geom"],["21","60.0","geom"]], takeaway: TT("ข้อความ → กริด: การแปลข้อมูลเป็นเรขาคณิตแบบตรงไปตรงมา", "Text → grid: a direct translation of data into geometry.") },
      { title: TT("เอนทิตี CIRCLE", "A CIRCLE entity"), body: TT("วงกลมใช้รหัส 10/20 เป็นจุดศูนย์กลาง และรหัส 40 เป็นรัศมี ต่างจากเส้นตรงที่ใช้สองจุด", "A circle uses 10/20 as center and code 40 as radius — unlike a line which uses two points."), render: "dxf_circle", dxf: [["0","CIRCLE","meta"],["10","50.0","geom"],["20","40.0","geom"],["40","25.0","geom"]], takeaway: TT("รหัสกลุ่มเดียวกัน (10/20) มีความหมายต่างกันตามชนิดเอนทิตี", "The same group code means different things per entity type.") },
    ],
  },
  {
    id: 3, icon: Database,
    title: TT("ภายในกล่องดำ DWG", "Inside the DWG Black Box"),
    sub: TT("Object Maps & Handles", "Object Maps & Handles"),
    primer: TT(
      "DWG เป็นไบนารีเชิงสัมพันธ์คล้ายฐานข้อมูล แต่ละวัตถุมี 'Handle' (เลขฐานสิบหกไม่ซ้ำ) เปรียบเหมือน Primary Key วัตถุไม่เก็บข้อมูลเลเยอร์ตรง ๆ แต่ชี้ไปยัง Handle ของเลเยอร์แทน ลดข้อมูลซ้ำซ้อน",
      "DWG is a relational binary, like a database. Every object has a Handle (unique hex) acting as a primary key. Objects point to a layer's Handle instead of duplicating its data."
    ),
    steps: [
      { title: TT("ลายเซ็นเวอร์ชัน (AC1032)", "Version signature (AC1032)"), body: TT("6 ไบต์แรกของ DWG คือสตริงเวอร์ชัน เช่น AC1032 = AutoCAD 2018+ บอก parser ว่าจะถอดรหัสโครงสร้างแบบไหน", "The first 6 bytes are a version string, e.g. AC1032 = AutoCAD 2018+. It tells the parser which structure to decode."), render: "dwg_header", hex: [B("41","meta","char","'A'"),B("43","meta","char","'C'"),B("31","meta","char","'1'"),B("30","meta","char","'0'"),B("33","meta","char","'3'"),B("32","meta","char","'2'"),B("00","struct","pad","\\0"),B("00","struct","pad","\\0")], takeaway: TT("Magic number / signature คือสิ่งแรกที่ parser อ่านเสมอ", "The magic number is always the first thing a parser reads.") },
      { title: TT("Object Map: ตารางที่อยู่", "Object Map: address table"), body: TT("DWG มี 'Object Map' จับคู่ Handle → ตำแหน่งไบต์จริง (offset) เหมือนสารบัญหนังสือ ทำให้กระโดดไปอ่านวัตถุใดก็ได้โดยไม่ต้องอ่านทั้งไฟล์", "The Object Map maps Handle → real byte offset, like a table of contents, letting it jump to any object."), render: "dwg_objectmap", hex: [B("2A","handle","handle","0x2A"),B("00","struct","len","→"),B("4F","handle","offset","0x4F"),B("01","handle","offset",""),B("3C","handle","handle","0x3C"),B("00","struct","len","→"),B("8A","handle","offset","0x8A"),B("02","handle","offset","")], takeaway: TT("Handle = พอยน์เตอร์เชิงตรรกะ; offset = ที่อยู่ทางกายภาพ", "Handle = logical pointer; offset = physical address.") },
      { title: TT("ตามรอยพอยน์เตอร์", "Trace the pointer"), body: TT("วัตถุ LINE (Handle 0x2A) มีฟิลด์ชี้ไป Handle ของเลเยอร์ (0x3C) ตอนเรนเดอร์ โปรแกรมจะตามพอยน์เตอร์ไปดึงสี/ความหนาเส้นจากเลเยอร์", "The LINE (0x2A) points to a layer Handle (0x3C). At render time the program follows it to fetch color/lineweight."), render: "dwg_trace", hex: [B("2A","handle","self","LINE"),B("3C","handle","ref","→0x3C"),B("9A","crc","crc","CRC"),B("99","crc","crc","CRC")], takeaway: TT("การชี้แทนการคัดลอก = ประหยัดที่และแก้ที่เดียวมีผลทุกที่", "Pointing instead of copying = saves space; edit once, affects all.") },
    ],
  },
  {
    id: 4, icon: Sigma,
    title: TT("คณิตศาสตร์ของรูปทรง", "The Math of Shapes"),
    sub: TT("Lines · Arcs · NURBS", "Lines · Arcs · NURBS"),
    primer: TT(
      "เรขาคณิตทุกชนิดถูกลดทอนเป็นตัวเลข เส้นตรง = 2 จุด, ส่วนโค้ง = ศูนย์กลาง+รัศมี+มุม, เส้นโค้งอิสระ (NURBS) = จุดควบคุม + Knots + น้ำหนัก ทศนิยมเก็บแบบ IEEE 754 (Float64 = 8 ไบต์)",
      "All geometry reduces to numbers. Line = 2 points; arc = center + radius + angles; NURBS = control points + knots + weights. Decimals use IEEE-754 (Float64 = 8 bytes)."
    ),
    steps: [
      { title: TT("เส้นตรง = 2 × Float64", "Line = 2 × Float64"), body: TT("เส้นตรงต้องการแค่จุดเริ่มและจุดปลาย แต่ละพิกัดเป็น IEEE 754 Float64 ขนาด 8 ไบต์ ตัวอย่างนี้คือ X=10.0 ในเลขฐานสิบหก", "A line needs only start & end. Each coordinate is an 8-byte IEEE-754 Float64. Shown: X=10.0 in hex."), render: "math_line", hex: [B("00","geom","f64","mant"),B("00","geom","f64",""),B("00","geom","f64",""),B("00","geom","f64",""),B("00","geom","f64",""),B("00","geom","f64",""),B("24","geom","f64","exp"),B("40","geom","f64","=10.0")], takeaway: TT("8 ไบต์ = ความแม่นยำ ~15-17 หลัก เพียงพอต่องานวิศวกรรม", "8 bytes ≈ 15-17 significant digits — ample for engineering.") },
      { title: TT("ส่วนโค้ง (Arc)", "Arc"), body: TT("ส่วนโค้งเก็บ: ศูนย์กลาง (Cx,Cy), รัศมี R, มุมเริ่ม θ₁, มุมจบ θ₂ จากค่าเหล่านี้คำนวณจุดด้วย (Cx+R·cosθ, Cy+R·sinθ)", "An arc stores center, radius R, start angle θ₁, end angle θ₂. Points: (Cx+R·cosθ, Cy+R·sinθ)."), render: "math_arc", hex: [B("Cx","geom","f64","50.0"),B("Cy","geom","f64","40.0"),B("R","geom","f64","25.0"),B("θ1","geom","f64","0°"),B("θ2","geom","f64","135°")], takeaway: TT("เก็บพารามิเตอร์ ไม่เก็บทุกจุด → กระชับและแม่นยำไม่จำกัด", "Store parameters, not points → compact & infinitely precise.") },
      { title: TT("NURBS: จุดควบคุม", "NURBS: control points"), body: TT("เส้นโค้ง NURBS นิยามด้วยจุดควบคุม เส้นโค้งจะถูก 'ดึง' เข้าหาจุดเหล่านี้ตามน้ำหนัก (Weight)", "A NURBS curve is defined by control points; the curve is 'pulled' toward them by each weight."), render: "math_nurbs_cp", hex: [B("P0","geom","f64","(10,10)"),B("P1","geom","f64","(40,90)"),B("P2","geom","f64","(80,20)"),B("P3","geom","f64","(95,70)")], takeaway: TT("จุดควบคุมไม่จำเป็นต้องอยู่บนเส้นโค้ง — มันแค่ 'ออกแรงดึง'", "Control points need not lie on the curve — they exert pull.") },
      { title: TT("NURBS: Knots & Weights", "NURBS: knots & weights"), body: TT("เวกเตอร์ Knot กำหนดช่วงพารามิเตอร์ที่ได้รับอิทธิพลจากจุดควบคุม Weight เพิ่ม/ลดแรงดึง การเพิ่มน้ำหนัก P1 จะดึงเส้นโค้งเข้าหามันมากขึ้น", "The knot vector controls influence ranges; weights raise/lower pull. Increasing P1's weight bends the curve toward it."), render: "math_nurbs_weight", hex: [B("k","struct","knot","[0,0,0,1,1,1]"),B("w0","crc","weight","1.0"),B("w1","crc","weight","3.0"),B("w2","crc","weight","1.0")], takeaway: TT("NURBS = ภาษากลางของเส้นโค้งทุกชนิด รวมถึงวงกลม/วงรีด้วย", "NURBS is the universal curve language — even circles/ellipses.") },
    ],
  },
  {
    id: 5, icon: Move3d,
    title: TT("ระบบพิกัดและบล็อก", "Coordinates & Blocks"),
    sub: TT("WCS · UCS · Transform Matrix", "WCS · UCS · Transform Matrix"),
    primer: TT(
      "WCS คือพิกัดโลกที่ตายตัว ส่วน UCS คือพิกัดผู้ใช้ที่หมุน/ย้ายได้ บล็อก (Block) คือชิ้นส่วนที่นิยามครั้งเดียวที่ (0,0) แล้วนำไป 'แทรก' (INSERT) ซ้ำได้หลายที่ ด้วยเมทริกซ์แปลง 4×4",
      "WCS is the fixed world frame; UCS is the movable user frame. A Block is defined once at (0,0) then INSERTed repeatedly via a 4×4 transform matrix."
    ),
    steps: [
      { title: TT("นิยามบล็อก 'เก้าอี้' ที่ (0,0)", "Define 'Chair' block at (0,0)"), body: TT("บล็อกถูกวาดในระบบพิกัดท้องถิ่นของมันเอง โดยมีจุดฐานที่ (0,0) เก็บเพียงครั้งเดียวในไฟล์ ไม่ว่าจะใช้กี่ตัว", "The block is drawn in its own local coordinates with a base point at (0,0). Stored only once."), render: "coord_blockdef", takeaway: TT("นิยามครั้งเดียว ใช้ซ้ำได้ไม่จำกัด = หลักการ DRY ของ CAD", "Define once, reuse infinitely — CAD's DRY principle.") },
      { title: TT("เอนทิตี INSERT + เมทริกซ์", "INSERT entity + matrix"), body: TT("INSERT เก็บเมทริกซ์แปลง 4×4 ที่รวม การปรับขนาด (Scale), การหมุน (Rotation) และการเลื่อน (Translation) ไว้ในเมทริกซ์เดียว", "INSERT stores a 4×4 matrix combining scale, rotation, and translation in one."), render: "coord_matrix", hex: [B("Sx","matrix","m11","1.0"),B("R","matrix","m12","rot"),B("Tx","matrix","m14","1050.5"),B("Ty","matrix","m24","200.0")], takeaway: TT("เมทริกซ์เดียว = แปลงพิกัดได้ครบทุกอย่างพร้อมกัน", "One matrix performs all transformations at once.") },
      { title: TT("คูณเมทริกซ์ → ตำแหน่งจริง", "Matrix multiply → final position"), body: TT("ทุกจุดยอดของเก้าอี้ถูกคูณด้วยเมทริกซ์: [x' y' 1] = [x y 1] × M ผลคือเก้าอี้ถูกย้ายไป (1050.5, 200.0) พร้อมหมุนและปรับขนาด", "Every vertex is multiplied: [x' y' 1] = [x y 1] × M. The chair moves to (1050.5, 200.0), rotated and scaled."), render: "coord_applied", takeaway: TT("การแปลงเชิงเส้นด้วยเมทริกซ์เป็นรากฐานของกราฟิกทั้งหมด", "Matrix linear transforms are the foundation of all graphics.") },
    ],
  },
  {
    id: 6, icon: Cpu,
    title: TT("สกัดเวกเตอร์เพื่อ AI", "Vector Extraction for AI"),
    sub: TT("From CAD to Vector Search", "From CAD to Vector Search"),
    primer: TT(
      "เพื่อให้ AI ค้นหา 'ชิ้นงานคล้ายกัน' (Similarity Search) เราต้องแปลงเรขาคณิตเป็น 'เวกเตอร์คุณลักษณะ' ตัวเลขล้วน ทิ้ง metadata เช่น สี เลเยอร์ ผู้แต่ง แล้วเก็บเฉพาะรูปร่าง จากนั้นใส่ลง Vector Database เพื่อค้นด้วยระยะ Cosine/Euclidean",
      "To let AI find 'similar parts', we convert geometry into a numeric feature vector — discarding metadata (color, layer, author) and keeping only shape — then store it in a vector database searched by cosine/Euclidean distance."
    ),
    steps: [
      { title: TT("กรองทิ้ง Metadata", "Filter out metadata"), body: TT("สคริปต์ Python (เช่น ezdxf) วนอ่านเอนทิตี แล้ว 'ข้าม' ทุกอย่างที่ไม่ใช่เรขาคณิต เช่น สี, เลเยอร์, ข้อความ, ตราประทับ", "A Python script (e.g. ezdxf) iterates entities and skips everything non-geometric: color, layer, text, title blocks."), render: "ai_filter", code: ["for e in msp:","  if e.dxftype()=='LINE':","    keep(e.dxf.start, e.dxf.end)","  # ignore color/layer/text"], takeaway: TT("AI สนใจ 'รูปร่าง' ไม่สนใจ 'การตกแต่ง'", "AI cares about shape, not decoration.") },
      { title: TT("สร้างเวกเตอร์คุณลักษณะ", "Build the feature vector"), body: TT("แต่ละเส้นถูกย่อเป็นฟีเจอร์: [X1,Y1,X2,Y2,ความยาว,มุม] เมื่อรวมทุกเอนทิตีและ Normalize จะได้เวกเตอร์ตัวเลขความยาวคงที่ที่แทน 'ลายเซ็นรูปทรง'", "Each line becomes [X1,Y1,X2,Y2,length,angle]. Aggregated and normalized, this is the part's 'shape signature'."), render: "ai_vector", code: ["v = [x1,y1,x2,y2,","     length, angle]","# → [0.10,0.20,0.90,","#    0.60,0.81,0.46]"], takeaway: TT("Normalize ทำให้ขนาด/ตำแหน่งไม่กระทบการเทียบรูปทรง", "Normalization makes size/position irrelevant to matching.") },
      { title: TT("ค้นหาความคล้าย (Vector Search)", "Similarity search"), body: TT("เวกเตอร์ถูกฝังในปริภูมิหลายมิติ ชิ้นงานที่รูปทรงคล้ายกันจะอยู่ใกล้กัน การค้นหาคือการหา 'เพื่อนบ้านใกล้สุด' (k-NN) ด้วยระยะ Cosine หรือ Euclidean", "Vectors live in a multidimensional space; similar shapes cluster. Search = nearest neighbors (k-NN) by cosine/Euclidean distance."), render: "ai_search", code: ["query → embed → vector","db.search(vector, k=5)","# returns nearest parts","# by cosine distance"], takeaway: TT("หลักการเดียวกับที่ขับเคลื่อนการค้นหาภาพ/ข้อความด้วย AI", "The same principle powering AI image/text search.") },
    ],
  },
];

/* ============================================================================
   GEOMETRY CANVAS
   ========================================================================== */
function GeometryCanvas({ token, lang }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (W === 0 || H === 0) return;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(56,189,248,0.07)"; ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = "rgba(56,189,248,0.16)";
    for (let x = 0; x <= W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const cx = W / 2, cy = H / 2;
    const sx = (v) => 36 + v * (W - 72) / 100;
    const sy = (v) => H - 30 - v * (H - 60) / 100;
    const rscale = (W - 72) / 100;
    const label = (tx, x, y, c = "#cbd5e1") => { ctx.fillStyle = c; ctx.font = "12px ui-monospace, monospace"; ctx.fillText(tx, x, y); };
    const dot = (x, y, c, r = 4) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

    const draw = {
      ecosystem() {
        ctx.strokeStyle = CAT.geom.color; ctx.lineWidth = 2.5; ctx.shadowColor = CAT.geom.glow; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 78, cy + 38); ctx.lineTo(cx + 78, cy - 38); ctx.stroke(); ctx.shadowBlur = 0;
        label(lang === "th" ? "ชิ้นงาน 2D เดียวกัน" : "Same 2D part", cx - 55, 24, "#facc15");
      },
      ecosystem_bars() {
        const data = [["DXF", 1.8, CAT.meta.color], ["DWG", 0.4, CAT.handle.color], ["STEP", 1.1, CAT.matrix.color]];
        const max = 2, bw = 64, gap = (W - 140 - bw * 3) / 2, base = H - 46;
        data.forEach(([n, v, c], i) => {
          const x = 70 + i * (bw + gap), h = (v / max) * (H - 110);
          ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 14; ctx.fillRect(x, base - h, bw, h); ctx.shadowBlur = 0;
          label(n, x + 14, base + 20, c); label(v + " KB", x + 4, base - h - 8, "#e2e8f0");
        });
      },
      dxf_line_0() { label("LINE @ WALLS", cx - 44, cy, "#facc15"); dot(sx(10), sy(20), CAT.geom.color, 5); },
      dxf_line_start() { dot(sx(10), sy(20), CAT.geom.color, 6); label("(10,20)", sx(10) + 8, sy(20), CAT.geom.color); },
      dxf_line_full() {
        ctx.strokeStyle = CAT.geom.color; ctx.lineWidth = 3; ctx.shadowColor = CAT.geom.glow; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(sx(10), sy(20)); ctx.lineTo(sx(90), sy(60)); ctx.stroke(); ctx.shadowBlur = 0;
        dot(sx(10), sy(20), "#fff", 5); dot(sx(90), sy(60), "#fff", 5);
        label("(10,20)", sx(10) + 6, sy(20) + 16, CAT.geom.color); label("(90,60)", sx(90) - 56, sy(60) - 8, CAT.geom.color);
      },
      dxf_circle() {
        ctx.strokeStyle = CAT.geom.color; ctx.lineWidth = 3; ctx.shadowColor = CAT.geom.glow; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(sx(50), sy(40), 25 * rscale, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
        dot(sx(50), sy(40), "#facc15", 4); label("R=25", sx(50) + 6, sy(40) - 6, "#facc15");
      },
      dwg_header() { label("AC1032", cx - 36, cy - 6, "#facc15"); label("AutoCAD 2018+", cx - 52, cy + 18, "#94a3b8"); },
      dwg_objectmap() {
        const rows = [["0x2A", "0x4F"], ["0x3C", "0x8A"]];
        label("Handle → Offset", 40, 40, "#22d3ee");
        rows.forEach(([h, o], i) => {
          const y = 78 + i * 42;
          ctx.fillStyle = CAT.handle.color; ctx.fillRect(40, y - 16, 66, 24); label(h, 50, y, "#06202a");
          label("→", 116, y, "#64748b");
          ctx.strokeStyle = CAT.struct.color; ctx.strokeRect(146, y - 16, 76, 24); label(o, 158, y, "#cbd5e1");
        });
      },
      dwg_trace() {
        label("LINE 0x2A", 40, 48, "#22d3ee");
        ctx.strokeStyle = CAT.handle.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(120, 76); ctx.lineTo(W - 130, 76); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W - 130, 76); ctx.lineTo(W - 140, 70); ctx.lineTo(W - 140, 82); ctx.fill();
        label("LAYER 0x3C", W - 150, 48, "#22d3ee");
        label(lang === "th" ? "ดึงสี/ความหนาเส้น" : "fetch color/weight", W - 175, 104, "#94a3b8");
      },
      math_line() {
        ctx.strokeStyle = CAT.geom.color; ctx.lineWidth = 3; ctx.shadowColor = CAT.geom.glow; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(sx(10), sy(15)); ctx.lineTo(sx(85), sy(75)); ctx.stroke(); ctx.shadowBlur = 0;
        dot(sx(10), sy(15), "#fff", 5); dot(sx(85), sy(75), "#fff", 5); label("Float64", sx(42), sy(48) - 10, "#ec4899");
      },
      math_arc() {
        const r = 25 * rscale;
        ctx.strokeStyle = CAT.geom.color; ctx.lineWidth = 3; ctx.shadowColor = CAT.geom.glow; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(sx(50), sy(40), r, 0, -2.356, true); ctx.stroke(); ctx.shadowBlur = 0;
        dot(sx(50), sy(40), "#facc15", 4);
        ctx.strokeStyle = "rgba(250,204,21,.5)"; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(sx(50), sy(40)); ctx.lineTo(sx(50) + r, sy(40)); ctx.stroke(); ctx.setLineDash([]);
        label("R", sx(50) + r / 2, sy(40) - 6, "#facc15"); label("θ", sx(50) + 12, sy(40) - 18, "#ec4899");
      },
      math_nurbs_cp() {
        const cps = [[10, 12], [40, 88], [80, 22], [95, 68]];
        ctx.strokeStyle = "rgba(148,163,184,.5)"; ctx.setLineDash([5, 4]); ctx.beginPath();
        cps.forEach(([x, y], i) => { i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)); }); ctx.stroke(); ctx.setLineDash([]);
        drawNurbs(ctx, cps, sx, sy, [1, 1, 1, 1]);
        cps.forEach(([x, y]) => dot(sx(x), sy(y), CAT.handle.color, 5));
        label("control pts", sx(40), sy(88) - 8, "#22d3ee");
      },
      math_nurbs_weight() {
        const cps = [[10, 12], [40, 88], [80, 22], [95, 68]];
        ctx.strokeStyle = "rgba(148,163,184,.4)"; ctx.setLineDash([5, 4]); ctx.beginPath();
        cps.forEach(([x, y], i) => { i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)); }); ctx.stroke(); ctx.setLineDash([]);
        drawNurbs(ctx, cps, sx, sy, [1, 3, 1, 1]);
        cps.forEach(([x, y], i) => dot(sx(x), sy(y), i === 1 ? CAT.crc.color : CAT.handle.color, i === 1 ? 8 : 5));
        label("w₁=3.0 ↑", sx(40), sy(88) - 8, "#a78bfa");
      },
      coord_blockdef() { drawChair(ctx, sx(20), sy(32), 1, 0); dot(sx(20), sy(32), "#facc15", 5); label("(0,0) base", sx(20) - 10, sy(32) + 30, "#facc15"); },
      coord_matrix() {
        label("[ Sx  R   0  Tx ]", 46, 66, "#fb923c"); label("[ R   Sy  0  Ty ]", 46, 92, "#fb923c");
        label("[ 0   0   1  0  ]", 46, 118, "#fb923c"); label("[ 0   0   0  1  ]", 46, 144, "#fb923c");
        label("Tx=1050.5  Ty=200.0", 46, 180, "#e2e8f0");
      },
      coord_applied() {
        ctx.globalAlpha = 0.3; drawChair(ctx, sx(15), sy(26), 0.8, 0); ctx.globalAlpha = 1;
        drawChair(ctx, sx(70), sy(66), 1.1, 0.5); dot(sx(70), sy(66), "#fb923c", 5);
        label("(1050.5, 200.0)", sx(70) - 34, sy(66) + 30, "#fb923c");
        ctx.strokeStyle = "rgba(251,146,60,.5)"; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(sx(15), sy(26)); ctx.lineTo(sx(70), sy(66)); ctx.stroke(); ctx.setLineDash([]);
      },
      ai_filter() {
        const items = [["color", false], ["layer", false], ["LINE", true], ["text", false], ["ARC", true]];
        items.forEach(([tx, keep], i) => {
          const y = 46 + i * 32;
          ctx.fillStyle = keep ? CAT.geom.color : "rgba(100,116,139,.25)"; ctx.fillRect(46, y - 15, 100, 22);
          label(tx, 56, y, keep ? "#1a0a14" : "#64748b");
          label(keep ? (lang === "th" ? "✓ เก็บ" : "✓ keep") : (lang === "th" ? "✕ ทิ้ง" : "✕ skip"), 160, y, keep ? "#ec4899" : "#475569");
        });
      },
      ai_vector() {
        label("[0.10, 0.20, 0.90,", 40, 64, "#ec4899"); label(" 0.60, 0.81, 0.46]", 40, 90, "#ec4899");
        label(lang === "th" ? "เวกเตอร์ความยาวคงที่" : "fixed-length vector", 40, 124, "#94a3b8");
        for (let i = 0; i < 6; i++) dot(56 + i * 28, 164, CAT.geom.color, 5);
      },
      ai_search() {
        dot(cx, cy, CAT.meta.color, 8); label("query", cx + 12, cy + 4, "#facc15");
        const ns = [[-70, -40], [60, -55], [-50, 58], [80, 44], [-90, 18]];
        ns.forEach(([dx, dy], i) => {
          dot(cx + dx, cy + dy, CAT.geom.color, i < 2 ? 6 : 4);
          if (i < 2) { ctx.strokeStyle = "rgba(236,72,153,.5)"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke(); }
        });
        label("k-NN", cx - 92, cy - 50, "#ec4899");
      },
    };
    (draw[token] || (() => label(lang === "th" ? "กำลังเตรียม…" : "preparing…", cx - 30, cy)))();
  }, [token, lang]);
  return <canvas ref={ref} className="w-full h-full block" />;
}

function drawNurbs(ctx, cps, sx, sy, w) {
  ctx.strokeStyle = CAT.geom.color; ctx.lineWidth = 3; ctx.shadowColor = CAT.geom.glow; ctx.shadowBlur = 10;
  ctx.beginPath();
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const b = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3];
    let X = 0, Y = 0, Ws = 0;
    for (let i = 0; i < 4; i++) { const bw = b[i] * w[i]; X += cps[i][0] * bw; Y += cps[i][1] * bw; Ws += bw; }
    X /= Ws; Y /= Ws;
    t === 0 ? ctx.moveTo(sx(X), sy(Y)) : ctx.lineTo(sx(X), sy(Y));
  }
  ctx.stroke(); ctx.shadowBlur = 0;
}

function drawChair(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = CAT.geom.color; ctx.lineWidth = 2.5; ctx.shadowColor = CAT.geom.glow; ctx.shadowBlur = 8;
  ctx.strokeRect(-16, -16, 32, 8); ctx.strokeRect(-16, -8, 32, 18);
  ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(-14, 26); ctx.moveTo(14, 10); ctx.lineTo(14, 26); ctx.stroke();
  ctx.shadowBlur = 0; ctx.restore();
}

/* ============================================================================
   PANELS
   ========================================================================== */
function HexByte({ b, idx, lang, hovered, setHovered }) {
  const c = CAT[b.cat] || CAT.struct;
  const on = hovered === idx;
  return (
    <div className="relative">
      <motion.button
        onMouseEnter={() => setHovered(idx)} onMouseLeave={() => setHovered(null)}
        initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}
        className="px-2 py-1 rounded font-mono text-sm font-semibold tracking-wider cursor-help"
        style={{ background: on ? c.color : "rgba(255,255,255,0.04)", color: on ? "#0b1120" : c.color, boxShadow: on ? `0 0 14px ${c.glow}` : "none", border: `1px solid ${c.color}33` }}>
        {b.hex}
      </motion.button>
      <AnimatePresence>
        {on && (
          <motion.div initial={{ opacity: 0, y: 4, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
            className="absolute z-30 left-1/2 -translate-x-1/2 mt-2 w-40 p-2 rounded-lg text-[11px] leading-relaxed pointer-events-none"
            style={{ background: "#0b1120f2", border: `1px solid ${c.color}`, boxShadow: `0 8px 30px ${c.glow}` }}>
            <div className="font-mono" style={{ color: c.color }}>{b.type}</div>
            <div className="text-slate-200">{I18N[lang].value}: <span className="font-mono">{b.val}</span></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CodePanel({ step, lang, hovered, setHovered }) {
  const t = I18N[lang];
  if (step.hex) {
    return (
      <div>
        <div className="text-xs text-slate-500 font-mono mb-2">{t.offset}: 0x0000 · {t.hoverHint}</div>
        <div className="flex flex-wrap gap-1.5">{step.hex.map((b, i) => <HexByte key={i} b={b} idx={i} lang={lang} hovered={hovered} setHovered={setHovered} />)}</div>
      </div>
    );
  }
  if (step.dxf) {
    return (
      <div className="font-mono text-sm space-y-1">
        {step.dxf.map(([code, val, cat], i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex gap-3 items-center">
            <span className="w-10 text-right" style={{ color: CAT.meta.color }}>{code}</span>
            <span className="text-slate-600">│</span>
            <span style={{ color: CAT[cat].color }}>{val}</span>
          </motion.div>
        ))}
      </div>
    );
  }
  if (step.code) {
    return (
      <div className="font-mono text-sm text-emerald-300 leading-relaxed">
        {step.code.map((l, i) => <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }} className="whitespace-pre">{l}</motion.div>)}
      </div>
    );
  }
  return <div className="text-slate-500 text-sm italic">{lang === "th" ? "— ฉากนี้เน้นการเรนเดอร์ภาพ ดูแผงด้านขวา —" : "— this step focuses on the visual render →"}</div>;
}

function TreePanel({ scene }) {
  const base = {
    1: [["FILE", "meta"], ["  ├ DXF (ascii)", "meta"], ["  ├ DWG (binary)", "handle"], ["  └ STEP (b-rep)", "matrix"]],
    2: [["ENTITIES", "meta"], ["  └ LINE", "geom"], ["      ├ layer: WALLS", "meta"], ["      ├ start: (10,20)", "geom"], ["      └ end: (90,60)", "geom"]],
    3: [["DWG", "meta"], ["  ├ Header AC1032", "meta"], ["  ├ ObjectMap", "handle"], ["  │   ├ 0x2A→0x4F", "handle"], ["  │   └ 0x3C→0x8A", "handle"], ["  └ LINE→layer 0x3C", "handle"]],
    4: [["GEOMETRY", "meta"], ["  ├ LINE: 2×f64", "geom"], ["  ├ ARC: c,r,θ₁,θ₂", "geom"], ["  └ NURBS", "geom"], ["      ├ ctrlPts", "handle"], ["      ├ knots", "struct"], ["      └ weights", "crc"]],
    5: [["MODEL_SPACE", "meta"], ["  ├ BLOCK 'Chair'@(0,0)", "geom"], ["  └ INSERT", "matrix"], ["      └ matrix 4×4", "matrix"]],
    6: [["PIPELINE", "meta"], ["  ├ parse entities", "geom"], ["  ├ drop metadata", "struct"], ["  ├ feature vector", "geom"], ["  └ vector DB / k-NN", "handle"]],
  };
  const nodes = base[scene.id] || [];
  return (
    <div className="font-mono text-sm space-y-1">
      {nodes.map(([tx, cat], i) => <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} style={{ color: CAT[cat].color }} className="whitespace-pre">{tx}</motion.div>)}
    </div>
  );
}

/* ============================================================================
   MAIN
   ========================================================================== */
export default function CadArchitecture() {
  const [lang, setLang] = useState("th");
  const [sceneIdx, setSceneIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [view, setView] = useState("raw");
  const [auto, setAuto] = useState(false);
  const [hovered, setHovered] = useState(null);

  const t = I18N[lang];
  const scene = SCENES[sceneIdx];
  const step = scene.steps[stepIdx];
  const totalSteps = SCENES.reduce((a, s) => a + s.steps.length, 0);
  const doneSteps = SCENES.slice(0, sceneIdx).reduce((a, s) => a + s.steps.length, 0) + stepIdx + 1;

  const goNext = useCallback(() => {
    if (stepIdx < scene.steps.length - 1) setStepIdx((s) => s + 1);
    else if (sceneIdx < SCENES.length - 1) { setSceneIdx((s) => s + 1); setStepIdx(0); }
    else setAuto(false);
  }, [stepIdx, sceneIdx, scene]);

  const goPrev = useCallback(() => {
    if (stepIdx > 0) setStepIdx((s) => s - 1);
    else if (sceneIdx > 0) { const ps = sceneIdx - 1; setSceneIdx(ps); setStepIdx(SCENES[ps].steps.length - 1); }
  }, [stepIdx, sceneIdx]);

  useEffect(() => { setHovered(null); }, [stepIdx, sceneIdx]);
  useEffect(() => { if (!auto) return; const id = setTimeout(goNext, 3200); return () => clearTimeout(id); }, [auto, goNext]);

  const jumpScene = (i) => { setSceneIdx(i); setStepIdx(0); setAuto(false); };
  const views = [
    { id: "raw", icon: Binary, label: t.viewRaw },
    { id: "tree", icon: GitBranch, label: t.viewTree },
    { id: "geom", icon: Box, label: t.viewGeom },
  ];
  const SceneIcon = scene.icon;

  return (
    <div className="w-full min-h-screen bg-[#0f172a] text-slate-100 flex flex-col"
      style={{ fontFamily: "'IBM Plex Sans Thai', ui-sans-serif, system-ui", backgroundImage: "radial-gradient(circle at 20% 0%, rgba(56,189,248,.06), transparent 40%), radial-gradient(circle at 80% 100%, rgba(236,72,153,.05), transparent 40%)" }}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet" />

      <header className="flex items-center justify-between px-5 py-3 border-b border-slate-800/80 backdrop-blur sticky top-0 z-40 bg-[#0f172a]/85">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg grid place-items-center" style={{ background: "linear-gradient(135deg,#22d3ee,#ec4899)" }}><Box size={20} className="text-[#0f172a]" /></div>
          <div>
            <h1 className="text-base font-bold leading-tight">{t.appTitle}</h1>
            <p className="text-[11px] text-slate-400 leading-tight">{t.appSubtitle}</p>
          </div>
        </div>
        <button onClick={() => setLang((l) => (l === "th" ? "en" : "th"))} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border border-cyan-400/40 text-cyan-300 hover:bg-cyan-400/10 transition">
          <Globe size={15} /> {t.langBtn}
        </button>
      </header>

      <nav className="flex gap-2 px-5 py-2.5 overflow-x-auto border-b border-slate-800/60 bg-[#0b1120]/40">
        {SCENES.map((s, i) => {
          const Ic = s.icon; const active = i === sceneIdx;
          return (
            <button key={s.id} onClick={() => jumpScene(i)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition border"
              style={{ background: active ? "rgba(34,211,238,.12)" : "transparent", borderColor: active ? "#22d3ee" : "#1e293b", color: active ? "#67e8f9" : "#94a3b8" }}>
              <Ic size={14} /> <span className="font-semibold">{i + 1}.</span> {s.title[lang]}
            </button>
          );
        })}
      </nav>

      <div className="px-5 pt-2">
        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
          <motion.div className="h-full rounded-full" style={{ background: "linear-gradient(90deg,#22d3ee,#ec4899)" }} animate={{ width: `${(doneSteps / totalSteps) * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
      </div>

      <main className="flex-1 grid gap-3 p-3 lg:p-4" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1.15fr)", gridTemplateRows: "minmax(240px,1fr) auto" }}>
        <section className="row-span-2 rounded-2xl border border-slate-800 bg-[#0b1120]/70 p-4 flex flex-col min-h-[420px]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm"><Binary size={16} /> {t.paneHex}</div>
            <div className="flex gap-1 bg-slate-800/60 rounded-lg p-0.5">
              {views.map((v) => {
                const Vi = v.icon; const on = view === v.id;
                return (
                  <button key={v.id} onClick={() => setView(v.id)} title={v.label} className="px-2 py-1 rounded-md text-[11px] flex items-center gap-1 transition" style={{ background: on ? "#22d3ee" : "transparent", color: on ? "#0b1120" : "#94a3b8" }}>
                    <Vi size={13} /> <span className="hidden sm:inline">{v.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1 overflow-auto rounded-xl bg-[#070d18] border border-slate-800/70 p-4" style={{ fontFamily: "'JetBrains Mono', ui-monospace" }}>
            <AnimatePresence mode="wait">
              <motion.div key={`${view}-${sceneIdx}-${stepIdx}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {view === "raw" && <CodePanel step={step} lang={lang} hovered={hovered} setHovered={setHovered} />}
                {view === "tree" && <TreePanel scene={scene} />}
                {view === "geom" && <div className="text-slate-400 text-sm">{lang === "th" ? "ดูการเรนเดอร์ที่แผงด้านขวาบน →" : "See render in the top-right pane →"}</div>}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-800">
            <div className="text-[11px] text-slate-500 mb-2">{t.legendTitle}</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {Object.entries(t.legend).map(([k, lbl]) => (
                <div key={k} className="flex items-center gap-2 text-[11px]">
                  <span className="w-3 h-3 rounded-sm" style={{ background: CAT[k].color, boxShadow: `0 0 8px ${CAT[k].glow}` }} />
                  <span className="text-slate-400">{lbl}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#0b1120]/70 p-4 flex flex-col min-h-[240px]">
          <div className="flex items-center gap-2 text-pink-300 font-semibold text-sm mb-2"><Eye size={16} /> {t.paneRender}</div>
          <div className="flex-1 rounded-xl overflow-hidden bg-[#070d18] border border-slate-800/70 relative min-h-[200px]">
            <AnimatePresence mode="wait">
              <motion.div key={`${sceneIdx}-${stepIdx}`} className="absolute inset-0" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <GeometryCanvas token={step.render} lang={lang} />
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#0b1120]/70 p-4 flex flex-col">
          <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm mb-2"><Info size={16} /> {t.paneInfo}</div>
          <AnimatePresence mode="wait">
            <motion.div key={`${sceneIdx}-${stepIdx}-info`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <SceneIcon size={16} className="text-cyan-300" />
                <span className="text-xs text-cyan-300 font-semibold">{t.sceneLabel} {scene.id} · {scene.title[lang]}</span>
              </div>
              <h2 className="text-lg font-bold text-white mb-1.5">{step.title[lang]}</h2>
              <p className="text-sm text-slate-300 leading-relaxed mb-3">{step.body[lang]}</p>
              {stepIdx === 0 && (
                <div className="mb-3 p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/20">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300 mb-1"><BookOpen size={13} /> {t.primer}</div>
                  <p className="text-[12.5px] text-slate-400 leading-relaxed">{scene.primer[lang]}</p>
                </div>
              )}
              <div className="p-3 rounded-xl bg-pink-500/5 border border-pink-500/20">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-pink-300 mb-1"><Zap size={13} /> {t.keyTakeaway}</div>
                <p className="text-[12.5px] text-slate-300 leading-relaxed">{step.takeaway[lang]}</p>
              </div>
            </motion.div>
          </AnimatePresence>
          <div className="mt-3 pt-3 border-t border-slate-800 flex items-center gap-2 flex-wrap">
            <button onClick={goPrev} disabled={sceneIdx === 0 && stepIdx === 0} className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-30 transition">
              <ChevronLeft size={16} /> {t.prev}
            </button>
            <button onClick={() => setAuto((a) => !a)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition" style={{ background: auto ? "#ec4899" : "rgba(236,72,153,.15)", color: auto ? "#0b1120" : "#f9a8d4", border: "1px solid #ec489955" }}>
              {auto ? <Pause size={15} /> : <Play size={15} />} {auto ? t.pause : t.play}
            </button>
            <button onClick={goNext} className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold transition" style={{ background: "linear-gradient(135deg,#22d3ee,#0891b2)", color: "#06202a" }}>
              {t.next} <ChevronRight size={16} />
            </button>
            <button onClick={() => { setSceneIdx(0); setStepIdx(0); setAuto(false); }} className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm border border-slate-700 text-slate-400 hover:bg-slate-800 transition ml-auto">
              <RotateCcw size={15} /> {t.reset}
            </button>
            <div className="w-full text-[11px] text-slate-500 font-mono mt-1">
              {t.stepLabel} {stepIdx + 1}/{scene.steps.length} · {doneSteps}/{totalSteps}{auto && <span className="text-pink-400"> · {t.autoOn}</span>}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
