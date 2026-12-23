// Every project on the site. Change a text here and it changes on the home page,
// the project page, the resume link previews and the sitemap.

export type Pose = 'type' | 'ai' | 'emb' | 'lidar' | 'sem'

export type Print = {
  title: string
  line: string
  /** what the picture shows, for people who cannot see it */
  alt: string
  /** width divided by height of the picture; 1.56 unless said otherwise */
  ratio?: number
}

export type Project = {
  slug: string
  /** the name in one line */
  name: string
  /** the name as it is set on the page, line by line */
  title: string[]
  /** the short line on the home page */
  line: string
  summary: string
  /** the colour of the top of the page */
  color: string
  /** true when the colour is light, so the text on it is dark */
  light?: boolean
  links: { label: string; href: string }[]
  caption: string
  /** what the main picture shows */
  alt: string
  credit?: { text: string; href: string; licence: string; licenceHref: string }
  /** the giant word, its colour if it differs from the page colour, and how the project works */
  word: string
  wordColor?: string
  how: string
  /** who sits or falls at the top of the page: a pose, or how far the falling figure is turned */
  top: Pose | number
  /** who stands on the giant word, and on which side */
  pose: Pose
  side: 'left' | 'right'
  prints: [Print, Print]
  /** type sizes from the design: page title, giant word and "Next project" title, wide screen then phone */
  size: { title: [number, number]; word: [number, number]; next: [number, number] }
  /** the title has a letter that hangs low, so the text below it needs more room */
  deep?: boolean
  /** Gubern shows three phone screens in place of one wide picture */
  phones?: { name: string; alt: string }[]
  /** width divided by height of the main picture; 1.6 unless said otherwise */
  ratio?: number
  /** length of the short video in seconds */
  video: number
  /** the walkthrough: its length, the seconds that play without sound in the big print (from, how long; never more than five), and what it shows */
  walk: { seconds: number; peek: [number, number]; line: string }
}

const gh = (path: string) => `https://github.com/${path}`
const code = (repo: string) => [{ label: 'View on GitHub', href: gh(`sandeepbollavaram/${repo}`) }]

export const projects: Project[] = [
  {
    slug: 'vayu',
    name: 'Vayu',
    title: ['Vayu'],
    line: 'A private AI command center for Windows',
    summary: 'A private AI command center for Windows. It runs Ollama and Gemma offline, and only goes online when you allow it.',
    color: '#0d4a57',
    links: code('Vayu'),
    caption: 'Vayu running on Windows',
    alt: 'The Vayu home screen: a glowing blue core, a command box, and status labels for local AI and the permission guard.',
    word: 'Private',
    how: 'Models run locally, with optional online providers. A permission gate checks every app action, and an audit log records what happened.',
    top: 'type',
    pose: 'ai',
    side: 'left',
    prints: [
      { title: 'Cloud AI starts off', line: 'Nothing goes online until you allow it.', alt: 'Vayu settings showing cloud AI disabled by default and no online key configured.' },
      { title: 'Just ask', line: 'Type what you need and press Run.', alt: 'The glowing Vayu core above the command box and its Run button.', ratio: 4 / 3 },
    ],
    size: { title: [240, 84], word: [304, 82], next: [150, 60] },
    deep: true,
    video: 23,
    walk: { seconds: 97.9, peek: [29.6, 4.6], line: 'It opens an app, then stops to ask before it does something riskier.' },
  },
  {
    slug: 'alos',
    name: 'ALOS',
    title: ['ALOS'],
    line: 'An offline assistant that talks back',
    summary: 'An offline assistant that listens, talks back and reaches real hardware.',
    color: '#43234f',
    links: code('ALOS'),
    caption: 'ALOS answering with a local model',
    alt: 'The ALOS workspace, with a chat in which the local model explains what an ESP32 is.',
    word: 'Listen',
    how: 'A local model handles requests by voice or on screen. An ESP32 bridge connects the assistant to its hardware.',
    top: 'ai',
    pose: 'emb',
    side: 'right',
    prints: [
      { title: 'Ask out loud', line: 'Replies come from a model on the laptop.', alt: 'A question about the ESP32 and the reply ALOS gave, close up.' },
      { title: 'Switch it off', line: 'Lights and fans, through an ESP32.', alt: 'The Smart Home Control screen with buttons for the light, fan, AC and heater.' },
    ],
    size: { title: [240, 84], word: [361, 98], next: [150, 60] },
    video: 23,
    walk: { seconds: 65.2, peek: [35.6, 4.6], line: 'A question, a reminder and a light switch. None of it needs the internet.' },
  },
  {
    slug: 'kairo',
    name: 'Kairo',
    title: ['Kairo'],
    line: 'A memory for AI coding agents',
    summary: 'A lasting memory for AI coding agents, built on MCP.',
    color: '#16294a',
    links: code('Kairo'),
    caption: 'Kairo Atlas maps how a codebase fits together',
    alt: 'Kairo Atlas: a dark map of a codebase, with modules as blue dots joined by lines around one green dot.',
    word: 'Remember',
    how: 'Kairo scans a repository and saves decisions, changes and checkpoints. The next coding agent reads them through MCP and picks up where the last one stopped.',
    top: -34,
    pose: 'type',
    side: 'left',
    prints: [
      { title: 'Follow a thread', line: 'Select a file to see what it touches.', alt: 'One module selected on the map, with bright lines to the five modules it touches.' },
      { title: 'Find the risk', line: 'Search and filter the whole project in 3D.', alt: 'The same map with three risky modules ringed in orange.' },
    ],
    size: { title: [240, 84], word: [207, 56], next: [150, 60] },
    video: 21.5,
    walk: { seconds: 85.9, peek: [39.7, 4.6], line: 'One agent stops halfway. The next one reads the note and goes on.' },
  },
  {
    slug: 'weapon',
    name: 'Weapon Detection',
    title: ['Weapon', 'Detection'],
    line: 'Live alerts with YOLOv8',
    summary: 'Spots weapons on camera and raises an alert, using YOLOv8 and OpenCV.',
    color: '#7a1f24',
    links: code('Security-Cams-Weapon-Detection-'),
    caption: 'The live dashboard, with a dataset photo and sample alerts',
    alt: 'The Security Camera Dashboard: a camera picture of a pistol on a table, above a log of alerts for a knife, a pistol and a rifle.',
    credit: {
      text: 'Pistol photo: weapon-detection-f1lih on Roboflow Universe',
      href: 'https://universe.roboflow.com/test-7awfy/weapon-detection-f1lih',
      licence: 'CC BY 4.0',
      licenceHref: 'https://creativecommons.org/licenses/by/4.0/',
    },
    word: 'Alert',
    how: 'The system reads camera footage frame by frame. A detection sends an alert and saves an evidence clip. A Flask dashboard shows the live feed and past alerts.',
    top: 14,
    pose: 'emb',
    side: 'right',
    prints: [
      { title: 'Every camera, live', line: 'Each feed updates in the browser.', alt: 'The Camera 0 panel, close up.' },
      { title: 'A log you can check', line: 'Time, camera, weapon and who was told.', alt: 'The alert log, with the time, camera and weapon of four sample alerts.' },
    ],
    size: { title: [239, 63], word: [380, 112], next: [142, 60] },
    video: 23.5,
    walk: { seconds: 63.3, peek: [17.3, 4.6], line: 'Three hits in a row, then a photo, a clip and three messages. Dataset pictures.' },
  },
  {
    slug: 'vibrance',
    name: 'Vibrance',
    title: ['Vibrance'],
    line: 'A desktop photo editor',
    summary: 'A desktop photo editor for enhancing, compressing and batch editing.',
    color: '#cf396c',
    links: code('vibrance'),
    caption: 'Editing a campus photo in Vibrance',
    alt: 'The Vibrance editor with an aerial photo of the campus and sliders for exposure, contrast and more.',
    word: 'Brighter',
    how: 'Open a photo to adjust or crop it, then export it at a smaller size. Batch processing applies the same edits to many files.',
    top: 'type',
    pose: 'sem',
    side: 'left',
    prints: [
      { title: 'Before and after', line: 'Compare every edit with the original.', alt: 'An aerial photo of the campus split down the middle: dull on the left, brighter on the right.' },
      { title: 'Filters', line: 'Pick a look, then fine-tune it.', alt: 'The colour panel in Vibrance, with sliders for temperature, tint and saturation.' },
    ],
    size: { title: [240, 69], word: [270, 73], next: [150, 60] },
    video: 20,
    walk: { seconds: 62.9, peek: [15.6, 3.6], line: 'One photo edited, then twelve of them squeezed under 300 KB.' },
  },
  {
    slug: 'vr',
    name: 'Kanchipuram VR',
    title: ['Kanchipuram', 'VR'],
    line: 'Walk a 1,300-year-old temple on Quest 3',
    summary: 'Walk through the Kailasanatha Temple on a Meta Quest 3.',
    color: '#d9a066',
    light: true,
    links: [],
    caption: 'The temple from above, from the project flythrough',
    alt: 'A 3D model of the Kailasanatha Temple seen from above, with palm trees around it.',
    word: 'Inside',
    wordColor: '#a8652a',
    how: 'The temple was modelled in Blender and built in Unity. Visitors walk the courtyard in a headset and hear the story along the way. The project is still in progress.',
    top: 24,
    pose: 'sem',
    side: 'right',
    prints: [
      { title: 'The courtyard', line: 'Recorded inside the Quest 3 headset.', alt: 'Carved stone panels around the temple courtyard, with a blue marker on the ground to walk to.' },
      { title: 'Between the pillars', line: 'Step off the path and look around.', alt: 'Tall sandstone pillars on both sides of a dark passage.' },
    ],
    size: { title: [177, 47], word: [352, 95], next: [105, 47] },
    video: 22.5,
    walk: { seconds: 70.3, peek: [8.4, 4.6], line: 'From a survey drawing of 1909 to a temple you can walk through.' },
  },
  {
    slug: 'anything',
    name: 'Anything Download',
    title: ['Anything', 'Download'],
    line: 'Download and convert media',
    summary: 'Paste a link or drop a file, then download, convert, compress or extract it.',
    color: '#2457e6',
    links: code('anything-download'),
    caption: 'The home page',
    alt: 'The Anything Download home page: “Paste anything. Get exactly what you need.” next to a box for a link or a file.',
    word: 'Paste',
    how: 'The workspace checks what a link or file allows and offers only the tools that fit. Results are temporary.',
    top: 'type',
    pose: 'ai',
    side: 'left',
    prints: [
      { title: '38 tools', line: 'Video, audio, images, PDFs and web pages.', alt: 'The tools page, with 38 tools in 6 categories.' },
      { title: 'One job each', line: 'Every tool says what it keeps, and for how long.', alt: 'The QR code generator, with a panel that explains its privacy and limits.' },
    ],
    size: { title: [240, 65], word: [380, 104], next: [145, 60] },
    video: 22,
    walk: { seconds: 92.4, peek: [30.3, 4.6], line: 'Getting the sound out of a video, and what it refuses to open.' },
  },
  {
    slug: 'gubern',
    name: 'Gubern',
    title: ['Gubern'],
    line: 'Self-hosted infrastructure in Go',
    summary: 'Self-hosted infrastructure in Go, run by AI agents and steered from your phone. Formerly VORTEX.',
    color: '#33256b',
    links: code('gubern'),
    caption: 'App design: home, chat and approvals',
    alt: '',
    word: 'Approve',
    how: 'Gubern runs on your own server. AI sub-agents handle infrastructure tasks and app builds, and you control them through Telegram or WhatsApp.',
    top: 14,
    pose: 'ai',
    side: 'right',
    prints: [
      { title: 'It asks first', line: 'Risky steps wait for your review.', alt: 'A medium-risk request to create a backup file, with Reject and Review buttons.' },
      { title: 'Only you', line: 'Approvals can require Face ID.', alt: 'A setting that asks for Face ID, a fingerprint or a PIN before an approval.' },
    ],
    size: { title: [240, 84], word: [270, 73], next: [150, 60] },
    phones: [
      { name: 'gubern-home', alt: 'The app’s home screen, listing the things that need a decision and the work that is running.' },
      { name: 'gubern-chat', alt: 'A chat in which the agent is asked to set up backups and requests approval to write a file.' },
      { name: 'gubern-review', alt: 'A high-risk action to restart a deployment, with a slider to approve it and a Reject button.' },
    ],
    video: 21,
    walk: { seconds: 100.8, peek: [52.4, 4.6], line: 'An agent wants to change a price in a sample shop. It has to wait for my yes.' },
  },
  {
    slug: 'shukra',
    name: 'Shukra',
    title: ['Shukra'],
    line: 'Kubernetes environments',
    summary: 'One YAML file becomes a full-stack Kubernetes environment.',
    color: '#1f5a3d',
    links: code('Shukra'),
    caption: 'The Shukra console on a local cluster',
    alt: 'The Shukra Web Console, with counts of environments that are ready and running.',
    word: 'One file',
    how: 'Shukra reads a single AppEnvironment file, then creates and updates every Kubernetes resource the application needs.',
    top: 'ai',
    pose: 'type',
    side: 'left',
    prints: [
      { title: 'See it all', line: 'Every environment in one console.', alt: 'One environment in the console, with its status and the resources it manages.' },
      { title: 'Built for you', line: 'The resources Shukra created.', alt: 'A terminal listing the deployment, services, config maps and pods that Shukra created.' },
    ],
    size: { title: [240, 84], word: [307, 83], next: [150, 60] },
    video: 22.5,
    walk: { seconds: 86.3, peek: [41, 4.6], line: 'I delete a running app, and Shukra builds it again on its own.' },
  },
  {
    slug: 'orbitx',
    name: 'Orbit-X',
    title: ['Orbit-X'],
    line: 'Rocket landing simulator',
    summary: 'A rocket simulator that launches, steers and lands softly on four legs.',
    color: '#b4441f',
    links: [],
    caption: 'Mission control replaying a simulated flight',
    alt: 'Mission control: a 3D rocket in flight, next to an artificial horizon and live readings of height and speed.',
    word: 'Landed',
    how: 'A physics engine flies the rocket and sends live data 50 times a second. Mission control draws the flight in 3D and can replay it at up to 20 times speed.',
    top: 24,
    pose: 'lidar',
    side: 'right',
    prints: [
      { title: 'Going up', line: 'A recorded flight, seen from the chase camera.', alt: 'The simulated rocket climbing, seen from the chase camera.' },
      { title: 'Coming home', line: 'Back over the pad, 52 seconds later.', alt: 'The simulated rocket standing over the landing pad at the end of its flight.' },
    ],
    size: { title: [240, 82], word: [306, 83], next: [150, 60] },
    video: 22,
    walk: { seconds: 104.7, peek: [56, 3.2], line: 'One complete simulated flight, from lift-off to standing on four legs.' },
  },
  {
    slug: 'agv',
    name: 'AGV',
    title: ['AGV'],
    line: 'A vehicle that drives itself',
    summary: 'Two vehicles that scan a room with LiDAR and drive themselves around it.',
    color: '#1b6f80',
    links: [
      { label: 'Raspberry Pi + Mega', href: gh('sandeepbollavaram/agv-raspberry-pi-mega') },
      { label: 'Laptop + ESP32', href: gh('sandeepbollavaram/agv-laptop-esp32') },
    ],
    caption: 'The laptop and ESP32 build, with its LiDAR on top',
    alt: 'A metal cart on a workbench with a battery, an ESP32 board, a motor driver and a round blue LiDAR on top.',
    word: 'Explore',
    how: 'One build pairs a Raspberry Pi with an Arduino Mega. The other thinks on a laptop and switches its motors through an ESP32. A phone steers it over Wi-Fi, or it drives alone.',
    top: 'lidar',
    pose: 'emb',
    side: 'left',
    prints: [
      { title: 'On the bench', line: 'Motors, drivers and a lot of wire.', alt: 'The vehicle from the side, with its battery, wheels and wiring.' },
      { title: 'Eyes on top', line: 'LiDAR measures the room all the way round.', alt: 'The vehicle from above, with the LiDAR in the middle of the picture.' },
    ],
    size: { title: [240, 84], word: [296, 80], next: [150, 60] },
    video: 22,
    walk: { seconds: 76.7, peek: [36.2, 4.6], line: 'The real control program in a simulated room: it stops, looks and turns.' },
  },
  {
    slug: 'sentinel',
    name: 'OCI SentinelMesh',
    title: ['OCI', 'SentinelMesh'],
    line: 'Oracle Cloud compliance',
    summary: 'Watches Oracle Cloud and flags anything that breaks the rules.',
    color: '#8a2323',
    links: code('oci-sentinelmesh'),
    caption: 'The dashboard, running on sample data',
    alt: 'The OCI SentinelMesh dashboard, with counts of critical, high, medium and low alerts above a list of findings.',
    word: 'Guard',
    how: 'A rules engine checks cloud resources against compliance rules. The dashboard shows what it finds and how that changes over time.',
    top: 'type',
    pose: 'sem',
    side: 'right',
    prints: [
      { title: 'What went wrong', line: 'Each finding comes with a fix. Sample data.', alt: 'A list of findings such as a public storage bucket, each with a recommended fix.' },
      { title: 'What it watches', line: 'Servers, storage, access and networks.', alt: 'A table of the sample cloud resources that SentinelMesh checks.' },
    ],
    size: { title: [171, 45], word: [372, 101], next: [102, 45] },
    video: 22,
    walk: { seconds: 83.9, peek: [21, 4.6], line: 'Twelve sample resources, eight problems, and how a rule finds them.' },
  },
  {
    slug: 'complaint',
    name: 'Complaint Intelligence',
    title: ['Complaint', 'Intelligence'],
    line: 'Complaints, start to finish',
    summary: 'A complaint platform for a housing finance company, from first call to final answer.',
    color: '#f07857',
    light: true,
    links: [],
    caption: 'The agent workspace, with made-up sample complaints',
    alt: 'The agent workspace: “What would you like to investigate?” above a queue of sample complaints.',
    word: 'Answered',
    wordColor: '#c2502f',
    how: 'Complaints arrive through many channels, including a voice agent that speaks seven languages. Investigations cite their evidence, and a person approves every resolution.',
    top: 'ai',
    pose: 'sem',
    side: 'left',
    prints: [
      { title: 'No proof, no answer', line: 'The AI stops when evidence is thin.', alt: 'A sample complaint in which the evidence check says “Insufficient” and lists what to ask the customer.' },
      { title: 'The big picture', line: 'Volume, category and deadlines. Sample data.', alt: 'An analytics page with the number of complaints, their categories and deadlines.' },
    ],
    size: { title: [197, 52], word: [230, 62], next: [117, 52] },
    video: 21,
    walk: { seconds: 95.9, peek: [36.9, 4.6], line: 'A made-up complaint, and the moment the AI would rather ask than guess.' },
  },
  {
    slug: 'socialworld',
    name: 'SocialWorld',
    title: ['SocialWorld'],
    line: 'Profiles as a 3D city',
    summary: 'A 3D city where social profiles become buildings.',
    color: '#2c7d3f',
    links: code('SocialWorld'),
    caption: 'Flying over the city',
    alt: 'A small white plane flying down a street between tall green, blue and purple buildings with name labels.',
    word: 'Skyline',
    how: 'The more followers a profile has, the taller its building. Visitors fly or drive through the city and select a building to open the profile.',
    top: 24,
    pose: 'type',
    side: 'right',
    prints: [
      { title: 'Fly low', line: 'A plane, a street and a lot of windows.', alt: 'The plane low over the road, with lit windows on both sides.' },
      { title: 'Taller is bigger', line: 'Height follows followers. Sample accounts.', alt: 'The plane passing two tall green buildings and one low one.' },
    ],
    size: { title: [195, 51], word: [307, 83], next: [116, 51] },
    video: 20.5,
    walk: { seconds: 62.1, peek: [10.6, 4.6], line: 'A flight through a sample city, and where a new building goes.' },
  },
  {
    slug: 'ecell',
    name: 'E-Cell',
    title: ['E-Cell'],
    line: 'Website for SCSVMV’s E-Cell',
    summary: 'The website for SCSVMV’s Entrepreneurship Cell. I’m its President and Team Lead.',
    color: '#f2a31b',
    light: true,
    links: [{ label: 'Visit the site', href: 'https://ecellscsvmv.in' }],
    caption: 'The E-Cell SCSVMV website',
    alt: 'The E-Cell SCSVMV home page: “Build what comes next.” over an aerial photo of the campus.',
    word: 'Build',
    wordColor: '#b86f00',
    how: 'Events, results and student publications live in one place. We ran YUKTI ’26 with 15 teams, APEX with 215 students signed up and Illuminate with 74 participants, and reached All-India rank 121 at NEC 2026.',
    top: 'sem',
    pose: 'ai',
    side: 'left',
    prints: [
      { title: 'Show up', line: 'Competitions, workshops and talks.', alt: 'The events page: “Show up. Build something.”' },
      { title: 'Read up', line: 'Founder stories and guides from students.', alt: 'The blog page, with a story about starting as a student.' },
    ],
    size: { title: [240, 84], word: [380, 112], next: [150, 60] },
    ratio: 5 / 3,
    video: 22,
    walk: { seconds: 60.9, peek: [18.3, 4.6], line: 'Our pitching event, the results and the student blog.' },
  },
  {
    slug: 'twinx',
    name: 'Industrial Twin X',
    title: ['Industrial', 'Twin X'],
    line: 'A simulated factory',
    summary: 'A simulated factory for finding faults before they happen.',
    color: '#46586a',
    links: code('industrial-twin-x'),
    caption: 'The simulated factory in 3D',
    alt: 'A 3D floor plan of the simulated factory, with three machines marked in orange.',
    word: 'Predict',
    how: 'The software models an industrial IoT site, so anomaly detection, predictive maintenance and fault recovery can all be tested in simulation.',
    top: 'lidar',
    pose: 'emb',
    side: 'right',
    prints: [
      { title: 'Every sensor', line: 'Heat, current, speed and vibration.', alt: 'Live charts of temperature, current, speed and vibration for one simulated motor.' },
      { title: 'Spot the odd one', line: 'Models flag a machine that drifts.', alt: 'A list of machines in which one is marked as an anomaly for overheating.' },
    ],
    size: { title: [236, 62], word: [306, 83], next: [140, 60] },
    video: 21.5,
    walk: { seconds: 115.3, peek: [108.4, 4.6], line: 'A simulated motor gets too hot, and the twin steps in by itself.' },
  },
  {
    slug: 'campuslab',
    name: 'Campus Lab',
    title: ['Campus Lab'],
    line: 'Lab equipment tracking',
    summary: 'Equipment management for campus labs: loans, returns and repairs. Built as a team.',
    color: '#0f6e66',
    links: code('Campus-Lab-Equipment-Management-System'),
    caption: 'Equipment inventory with live stock levels',
    alt: 'A table of lab equipment with the number available and a status for each item.',
    word: 'Returned',
    how: 'A Flask app tracks every loan, return and repair. MySQL keeps the records, with views, triggers and transactions.',
    top: 'emb',
    pose: 'lidar',
    side: 'left',
    prints: [
      { title: 'Borrow it', line: 'Stock updates by itself. Sample data.', alt: 'The borrow page after a loan was saved, with the stock level already lowered.' },
      { title: 'Not that many', line: 'The database refuses what is not there.', alt: 'An error message: 20 items were requested, but only 7 are available.' },
    ],
    size: { title: [188, 50], word: [248, 67], next: [111, 50] },
    video: 21,
    walk: { seconds: 63, peek: [21, 4.6], line: 'Three tools go out, someone wants twenty, and the database says no. Sample names.' },
  },
  {
    slug: 'erp',
    name: 'University ERP',
    title: ['University', 'ERP'],
    line: 'A portal for every role',
    summary: 'One portal for every role on campus, and a student app with QR attendance.',
    color: '#234a9c',
    links: [],
    caption: 'The head of department view, with sample data',
    alt: 'The head of department dashboard, with attendance, faculty and leave counts and a seven-day chart.',
    word: 'Present',
    how: 'The web portal and the Flutter student app share one backend. Students scan a QR code for attendance, and the portal handles records and approvals.',
    top: 'sem',
    pose: 'type',
    side: 'right',
    prints: [
      { title: 'Who is here', line: 'Attendance by class. Sample data.', alt: 'The attendance page, with a switch for each sample student.' },
      { title: 'Scan in', line: 'One QR code marks the class. Sample data.', alt: 'A QR code that expires in five minutes, next to a list of the sample students who have scanned it.' },
    ],
    size: { title: [230, 61], word: [283, 77], next: [137, 60] },
    video: 21.5,
    walk: { seconds: 88.5, peek: [36.5, 3.9], line: 'One class hour, by hand and by QR code, with sample names.' },
  },
  {
    slug: 'pupixel',
    name: 'Pupixel',
    title: ['Pupixel'],
    line: 'A pixel dog for Chrome',
    summary: 'A pixel dog for Chrome that chases your cursor.',
    color: '#ffd45c',
    light: true,
    links: [{ label: 'View on GitHub', href: gh('11249a040-sandeep/Pupixel') }],
    caption: 'The dog, ball and kennel, drawn in code',
    alt: 'A brown pixel-art dog, a green ball and a kennel with a purple roof.',
    word: 'Fetch',
    wordColor: '#121a24',
    how: 'The extension adds a small dog to any webpage. It follows your cursor, and its settings live in the popup.',
    top: -34,
    pose: 'type',
    side: 'left',
    prints: [
      { title: 'Follows you', line: 'It trots after the cursor on any page.', alt: 'The dog walking across a webpage: “Any webpage. Now with a dog.”' },
      { title: 'Home time', line: 'Then back to its kennel in the corner.', alt: 'The dog on its way to the kennel in the bottom corner of the page.' },
    ],
    size: { title: [240, 84], word: [380, 105], next: [150, 60] },
    deep: true,
    video: 18,
    walk: { seconds: 67.8, peek: [8.2, 4.6], line: 'It fetches, gets tired and goes home, right here on this website.' },
  },
  {
    slug: 'lamphall',
    name: 'Lamphall',
    title: ['Lamphall'],
    line: 'A study room on the internet',
    summary: 'A quiet place to study with other students. Pick a room, write down your goal, and share one clock with everyone in it.',
    color: '#5a2f1c',
    links: [{ label: 'Visit the site', href: 'https://lamphall.com' }],
    caption: 'The start page at lamphall.com',
    alt: 'The Lamphall start page: “Study alone, together.” above a crowd of students, drawn in grey.',
    word: 'Together',
    wordColor: '#a3441f',
    how: 'The website is built with Next.js, and every table in its Supabase database checks who is asking. One clock on the server keeps the whole room on the same minute. Live video goes through LiveKit.',
    top: 'sem',
    pose: 'type',
    side: 'right',
    prints: [
      { title: 'One clock', line: 'The whole room sees the same minute. Sample room.', alt: 'A focus room with a big clock at 49:49. Below it, three sample students at their desks, each with a goal.' },
      { title: 'Pick a room', line: 'Quiet, on video or in class. Sample rooms.', alt: 'Four rooms that are open now: a class on page replacement, a video room for physics, and two focus rooms.' },
    ],
    size: { title: [240, 69], word: [240, 65], next: [150, 60] },
    deep: true,
    video: 21.5,
    walk: { seconds: 92, peek: [45.5, 4.6], line: 'A sample student picks a room, writes down a goal and gets to work.' },
  },
]

export const bySlug = (slug: string) => projects.find((p) => p.slug === slug)

export const nextOf = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug)
  return projects[(i + 1) % projects.length]!
}

const pick = (...slugs: string[]) => slugs.map((s) => bySlug(s)!)

/** the six large prints on the home page, in order */
export const featured = pick('vayu', 'vr', 'kairo', 'alos', 'vibrance', 'weapon')

/** the list under them: Lamphall first, then all the others, so a new project shows up by itself */
const first = pick('lamphall')
export const more = [...first, ...projects.filter((p) => ![...featured, ...first].includes(p))]

/** the picture that stands for a project in a small print */
export const cover = (p: Project) => (p.slug === 'vibrance' ? 'vibrance-a' : p.phones ? 'gubern-a' : `${p.slug}-main`)
