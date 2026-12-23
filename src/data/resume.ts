// The resume page and the PDF are both made from this file. Keep phone numbers out of it: both are public.
export const resume = {
  line: 'I build AI systems, cloud platforms and the hardware they run on.',
  experience: [
    {
      role: 'AI/ML Engineer',
      place: 'Algorithec Private Limited',
      dates: 'June 2026 to present',
      lines: [
        'Helped design and build an AI commerce decision engine, across its backend and decision layer.',
        'Built the ONDC API integration and the firewall layer that protects it.',
        'Led the engineering team on assigned work during the internship phase.',
      ],
    },
    {
      role: 'Software Engineer',
      place: 'Flexdee Technologies',
      dates: 'January 2025 to present',
      lines: ['Worked on the company website and email ecosystem.'],
    },
  ],
  leadership: [
    {
      role: 'President and Team Lead',
      place: 'E-Cell SCSVMV',
      dates: 'May 2026 to present',
      lines: [
        'Leads a 16-member core team.',
        'Led the team to the finals of the National Entrepreneurship Challenge 2026 by E-Cell IIT Bombay: All-India rank 121 of more than 1,600 teams.',
        'Ran three events: YUKTI ’26 with 15 teams, APEX with 215 students signed up, and Illuminate, an IIT Bombay workshop, with 74 participants.',
        'Designed, built and maintains the E-Cell website.',
      ],
    },
  ],
  education: [{ role: 'B.Tech, Computer Science', place: 'SCSVMV University', dates: '2024 to 2028', lines: ['Computer Science and Engineering'] }],
  projects: [
    { slug: 'anything', name: 'Anything Download', line: 'A private media toolkit with 38 tools, running on Oracle Cloud.' },
    { slug: 'gubern', name: 'Gubern', line: 'Self-hosted infrastructure in Go, with AI agents and human approval.' },
    { slug: 'kairo', name: 'Kairo', line: 'Memory for AI coding agents, built on MCP.' },
    { slug: 'alos', name: 'ALOS', line: 'An offline AI assistant with voice and an ESP32 touchscreen.' },
    { slug: 'shukra', name: 'Shukra', line: 'A Kubernetes operator that builds an environment from one YAML file.' },
  ],
  skills: [
    { name: 'AI', list: 'AI agents, MCP, RAG, vector databases, Ollama, Whisper' },
    { name: 'Hardware', list: 'ESP32, Raspberry Pi, Arduino, LiDAR, C++' },
    { name: 'Platforms', list: 'Go, Kubernetes, Helm, Kubebuilder, gRPC, Docker, GitHub Actions' },
    { name: 'Apps', list: 'Python, TypeScript, FastAPI, Next.js, Flutter, C# and WinUI 3, PostgreSQL, Redis' },
  ],
  certificates: [
    { name: 'Introduction to Generative AI', from: 'Google', date: 'Dec 2026' },
    { name: 'Claude Code in Action', from: 'Anthropic', date: 'Dec 2026' },
    { name: 'Optimize your campaign with Meta Advantage+', from: 'Meta', date: 'Dec 2026' },
    { name: 'Fundamentals of LLMs', from: 'Hugging Face', date: 'Nov 2026' },
    { name: 'AI capabilities and limitations', from: 'Anthropic', date: 'Nov 2026' },
    { name: 'Claude Code 101', from: 'Anthropic', date: 'Nov 2026' },
    { name: 'Java Training, 92.5%', from: 'IIT Bombay, EduPyramids', date: 'Oct 2026' },
    { name: 'Azure Cloud Infrastructure', from: 'Microsoft', date: 'Feb 2026' },
    { name: 'Security, Compliance and Identity', from: 'Microsoft', date: 'Feb 2026' },
    { name: 'AI Concepts for Developers', from: 'Microsoft', date: 'Feb 2026' },
  ],
  awards: [
    { name: 'First place, Apogee 2026', line: 'Neuromorphic Computing paper' },
    { name: 'All-India rank 121, NEC 2026', line: 'National Entrepreneurship Challenge, IIT Bombay' },
    { name: 'AWS AI Practitioner Challenge', line: 'Udacity course, April 2026' },
    { name: '48 learning badges', line: 'Microsoft Learn' },
  ],
}
