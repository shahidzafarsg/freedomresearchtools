/**
 * Colour themes, shared by the PRISMA and Gantt modules. A theme is a handful
 * of colours; the designs decide how they are used.
 */
export interface Theme {
  id: string
  name: string
  /** Canvas background. */
  bg: string
  /** Main text. */
  text: string
  /** The main flow: records carried forward, and task bars. */
  primary: string
  /** Records and reports excluded. */
  exclude: string
  /** Headers, included studies and milestones. */
  accent: string
  /** Series colours for Gantt phases, and the phase labels of PRISMA. */
  palette: string[]
}

export const THEMES: Theme[] = [
  {
    id: 'prisma', name: 'PRISMA Classic', bg: '#ffffff', text: '#1f2937',
    primary: '#4a78b5', exclude: '#8a94a6', accent: '#e6b422',
    palette: ['#9fc3e7', '#9fc3e7', '#9fc3e7', '#9fc3e7', '#4a78b5', '#e6b422'],
  },
  {
    id: 'ocean', name: 'Ocean', bg: '#ffffff', text: '#0f2a43',
    primary: '#1d6fb8', exclude: '#e0645c', accent: '#14a38b',
    palette: ['#1d6fb8', '#14a38b', '#f0a202', '#e0645c', '#7b61c9', '#3fa7d6'],
  },
  {
    id: 'freedom', name: 'Freedom Teal', bg: '#ffffff', text: '#134e4a',
    primary: '#0d9488', exclude: '#e11d48', accent: '#4f46e5',
    palette: ['#0d9488', '#4f46e5', '#f59e0b', '#e11d48', '#0891b2', '#7c3aed'],
  },
  {
    id: 'mono', name: 'Monochrome', bg: '#ffffff', text: '#111111',
    primary: '#333333', exclude: '#777777', accent: '#111111',
    palette: ['#2b2b2b', '#555555', '#7a7a7a', '#9e9e9e', '#404040', '#686868'],
  },
  {
    id: 'forest', name: 'Forest', bg: '#fbfdf8', text: '#1f3322',
    primary: '#2f7d4a', exclude: '#b5543c', accent: '#8a6d1d',
    palette: ['#2f7d4a', '#6a994e', '#a7c957', '#bc6c25', '#386641', '#dda15e'],
  },
  {
    id: 'sunset', name: 'Sunset', bg: '#fffaf5', text: '#3b1f1a',
    primary: '#e76f51', exclude: '#6d597a', accent: '#f4a261',
    palette: ['#e76f51', '#f4a261', '#e9c46a', '#2a9d8f', '#264653', '#b56576'],
  },
  {
    id: 'berry', name: 'Berry', bg: '#fffbfd', text: '#3a1030',
    primary: '#a4286a', exclude: '#5c5c7a', accent: '#e56b9f',
    palette: ['#a4286a', '#e56b9f', '#6a4c93', '#f28482', '#c9184a', '#8e7dbe'],
  },
  {
    id: 'lavender', name: 'Lavender', bg: '#fcfbff', text: '#2e2448',
    primary: '#7b61c9', exclude: '#c9607c', accent: '#4ea5d9',
    palette: ['#7b61c9', '#4ea5d9', '#b388eb', '#f7aef8', '#8093f1', '#72ddf7'],
  },
  {
    id: 'slate', name: 'Slate', bg: '#ffffff', text: '#1e293b',
    primary: '#475569', exclude: '#dc2626', accent: '#0ea5e9',
    palette: ['#475569', '#0ea5e9', '#64748b', '#f97316', '#334155', '#22c55e'],
  },
  {
    id: 'coral', name: 'Coral Reef', bg: '#ffffff', text: '#12343b',
    primary: '#ff6f59', exclude: '#43aa8b', accent: '#254441',
    palette: ['#ff6f59', '#43aa8b', '#f7b538', '#254441', '#db504a', '#4d9de0'],
  },
  {
    id: 'amber', name: 'Amber', bg: '#fffdf7', text: '#3a2a05',
    primary: '#d97706', exclude: '#7c2d12', accent: '#65a30d',
    palette: ['#d97706', '#65a30d', '#b45309', '#0891b2', '#a16207', '#9333ea'],
  },
  {
    id: 'royal', name: 'Royal', bg: '#ffffff', text: '#101b3d',
    primary: '#1e3a8a', exclude: '#9f1239', accent: '#c59b27',
    palette: ['#1e3a8a', '#c59b27', '#3b82f6', '#9f1239', '#1e40af', '#d4a017'],
  },
  {
    id: 'nordic', name: 'Nordic', bg: '#f8fafc', text: '#2e3440',
    primary: '#5e81ac', exclude: '#bf616a', accent: '#a3be8c',
    palette: ['#5e81ac', '#88c0d0', '#a3be8c', '#ebcb8b', '#d08770', '#b48ead'],
  },
  {
    id: 'pastel', name: 'Pastel', bg: '#ffffff', text: '#374151',
    primary: '#7fb7e6', exclude: '#f4a3a8', accent: '#a8d8b9',
    palette: ['#7fb7e6', '#a8d8b9', '#f9d57e', '#f4a3a8', '#c3aed6', '#9edcd9'],
  },
  {
    id: 'safe', name: 'Colour-blind Safe', bg: '#ffffff', text: '#1a1a1a',
    primary: '#0072b2', exclude: '#d55e00', accent: '#009e73',
    palette: ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00'],
  },
  {
    id: 'cherry', name: 'Cherry', bg: '#ffffff', text: '#2b0b0e',
    primary: '#b91c1c', exclude: '#6b7280', accent: '#f59e0b',
    palette: ['#b91c1c', '#f59e0b', '#7f1d1d', '#ef4444', '#92400e', '#fca5a5'],
  },
  {
    id: 'midnight', name: 'Midnight', bg: '#0f172a', text: '#e2e8f0',
    primary: '#38bdf8', exclude: '#f472b6', accent: '#a78bfa',
    palette: ['#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#fbbf24', '#60a5fa'],
  },
  {
    id: 'graphite', name: 'Graphite', bg: '#1c1c1e', text: '#f2f2f7',
    primary: '#0a84ff', exclude: '#ff453a', accent: '#30d158',
    palette: ['#0a84ff', '#30d158', '#ff9f0a', '#ff453a', '#bf5af2', '#64d2ff'],
  },
  {
    id: 'emerald-night', name: 'Emerald Night', bg: '#0b1f1a', text: '#e6f4ef',
    primary: '#34d399', exclude: '#fb7185', accent: '#fcd34d',
    palette: ['#34d399', '#fcd34d', '#60a5fa', '#fb7185', '#a78bfa', '#2dd4bf'],
  },
  {
    id: 'solar', name: 'Solarised', bg: '#fdf6e3', text: '#073642',
    primary: '#268bd2', exclude: '#dc322f', accent: '#859900',
    palette: ['#268bd2', '#859900', '#b58900', '#dc322f', '#6c71c4', '#2aa198'],
  },
]

export function getTheme(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}
