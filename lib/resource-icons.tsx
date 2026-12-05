import {
  Sparkles, Palette, LayoutTemplate, Type, Shapes, Image as ImageIcon, Server, Braces, FileText, BookOpen,
  Wand2, Code2, Blocks, Film, Music, Smile, PenTool, Layers, Brush, Rocket, Database, Search, Megaphone,
  Briefcase, GraduationCap, ShieldCheck, Terminal, FileSpreadsheet, Gauge, Globe, Folder, Wrench, Camera, Box,
} from 'lucide-react'

// Category icons for /resources. Stored in resource_categories.icon as one of
// these keys (not an Iconify name): icons are compiled in, so a key the map
// doesn't know falls back to Folder instead of loading anything at runtime.
export const RESOURCE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sparkles: Sparkles, palette: Palette, layout: LayoutTemplate, type: Type, shapes: Shapes, image: ImageIcon,
  server: Server, braces: Braces, text: FileText, book: BookOpen, wand: Wand2, code: Code2, blocks: Blocks,
  film: Film, music: Music, smile: Smile, pen: PenTool, layers: Layers, brush: Brush, rocket: Rocket,
  database: Database, search: Search, megaphone: Megaphone, briefcase: Briefcase, graduation: GraduationCap,
  shield: ShieldCheck, terminal: Terminal, spreadsheet: FileSpreadsheet, gauge: Gauge, globe: Globe,
  wrench: Wrench, camera: Camera, box: Box, folder: Folder,
}

export function ResourceIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && RESOURCE_ICONS[name]) || Folder
  return <Icon className={className} />
}
