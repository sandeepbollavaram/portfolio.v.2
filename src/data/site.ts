// The text and links of the home page and everything that is shared between pages.
import type { Pose } from './projects'

/** Used in link previews and the sitemap. Set NEXT_PUBLIC_SITE_URL to change it. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.sandeepkumarbollavaram.in').replace(/\/$/, '')

export const me = {
  first: 'Sandeep',
  name: 'Sandeep Kumar Bollavaram',
  role: 'AI, platforms and embedded systems',
  place: 'Kanchipuram, India',
  email: 'bollavaramsandeep@gmail.com',
  linkedin: 'https://www.linkedin.com/in/sandeepbollavaram',
  github: 'https://github.com/sandeepbollavaram',
  description:
    'I’m an AI/ML engineer and computer science student in Kanchipuram, Tamil Nadu. I build AI agents, cloud platforms, robots and the hardware they run on.',
}

export const resumePdf = '/Sandeep-Kumar-Bollavaram-Resume.pdf'

export const about = {
  heading: ['I build AI systems', 'and the machines', 'they run on.'],
  text: 'I’m an AI/ML engineer and computer science student in Kanchipuram, Tamil Nadu. I like problems that end in something you can hold, open or drive.',
  // Checked on GitHub on 22 December 2026: 3,694 contributions in 2026. A figure for one named year never goes out of date.
  stats: [
    { value: '3,600+', label: ['GitHub contributions', 'in 2026'] },
    { value: '30+', label: ['projects', 'built'] },
  ],
}

/** The four giant words. `press` is the letter that the figure lands on, counted from 0. */
export const ledges: { word: string; text: string; pose: Pose; press: number; alt: string; see: { label: string; href: string }[] }[] = [
  {
    word: 'Agents',
    text: 'I build AI agents, run language models offline and give coding tools a memory.',
    pose: 'ai',
    press: 3.6,
    alt: 'Sandeep at a desk with a large screen showing a neural network.',
    see: [
      { label: 'Vayu', href: '/work/vayu' },
      { label: 'Kairo', href: '/work/kairo' },
      { label: 'ALOS', href: '/work/alos' },
    ],
  },
  {
    word: 'Hardware',
    text: 'ESP32, Arduino and Raspberry Pi. Boards, sensors and a soldering iron.',
    pose: 'emb',
    press: 2,
    alt: 'Sandeep at a workbench, soldering a circuit board.',
    see: [
      { label: 'ALOS', href: '/work/alos' },
      { label: 'AGV', href: '/work/agv' },
    ],
  },
  {
    word: 'Robots',
    text: 'A guided vehicle that maps the room with LiDAR and drives itself around it.',
    pose: 'lidar',
    press: 3,
    alt: 'Sandeep sitting on the floor, working on a small robot with a LiDAR on top.',
    see: [
      { label: 'AGV', href: '/work/agv' },
      { label: 'Orbit-X', href: '/work/orbitx' },
    ],
  },
  {
    word: 'Ideas',
    text: 'I explain hard things simply, like chips that work the way neurons do.',
    pose: 'sem',
    press: 0.9,
    alt: 'Sandeep standing next to a screen, explaining a drawing of a neuron.',
    see: [{ label: 'My award for it', href: '/resume#awards' }],
  },
]

export const experience = [
  { role: ['AI/ML Engineer'], place: 'Algorithec', dates: 'June 2026 to present', line: 'Helped build an AI commerce decision engine that connects to ONDC.' },
  { role: ['Software Engineer'], place: 'Flexdee Technologies', dates: 'January 2025 to present', line: 'Worked on the company website and email ecosystem.' },
  { role: ['President, E-Cell'], place: 'E-Cell SCSVMV', dates: 'Since May 2026', line: 'All-India rank 121 at NEC 2026, out of more than 1,600 teams. Ran YUKTI ’26, APEX and Illuminate.' },
  { role: ['B.Tech, Computer', 'Science'], place: 'SCSVMV University', dates: '2024 to 2028', line: 'First place in Neuromorphic Computing at Apogee 2026.' },
]

export const tools = [
  { name: 'AI', list: 'MCP, RAG, agents, Ollama, vector memory' },
  { name: 'Hardware', list: 'ESP32, Raspberry Pi, Arduino, LiDAR' },
  { name: 'Platforms', list: 'Go, Kubernetes, Helm, gRPC' },
  { name: 'Apps', list: 'Next.js, FastAPI, Flutter, PostgreSQL, Redis' },
]

/** the five certificates on the home page; the resume lists all ten */
export const topCertificates = [
  { name: 'Claude Code in Action', from: 'Anthropic' },
  { name: 'Introduction to Generative AI', from: 'Google' },
  { name: 'Fundamentals of LLMs', from: 'Hugging Face' },
  { name: 'Azure Cloud Infrastructure', from: 'Microsoft' },
  { name: 'Java Training, 92.5%', from: 'IIT Bombay, EduPyramids' },
]

export const contact = {
  heading: 'Let’s talk.',
  line: 'I’d love to hear what you’re working on.',
}
