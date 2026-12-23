// Photos by other people that are part of a project, named on its page.
// Every one is on Wikimedia Commons, under the licence next to the name.

type Licence = 'CC BY 2.0' | 'CC BY 3.0' | 'CC BY-SA 3.0' | 'CC BY-SA 4.0'
export type Photos = { by: string; licence: Licence; files: string[] }

export const licences: Record<Licence, string> = {
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
}

export const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`

const mortel = (n: number, id: string) => `Kailasanatha_Temple,_dedicated_to_Shiva,_Pallavve_period,_early_7th_century,_Kanchipuram_(${n})_(${id}).jpg`

export const photos: Record<string, Photos[]> = {
  vr: [
    {
      by: 'Richard Mortel',
      licence: 'CC BY 2.0',
      files: [
        mortel(14, '37200434740'),
        mortel(19, '36787878443'),
        mortel(20, '23606060068'),
        mortel(21, '37457592411'),
        mortel(23, '37200352990'),
        mortel(25, '36748469264'),
        mortel(27, '36748444944'),
        mortel(28, '37426676562'),
        mortel(30, '37410250296'),
        mortel(31, '37410243966'),
        mortel(33, '23605943468'),
        mortel(40, '36787645543'),
      ],
    },
    {
      by: 'Bikash Das',
      licence: 'CC BY 2.0',
      files: ['7th_century_Sri_Kailashnathar_Temple_Kanchipuram_Tamil_Nadu_India_01_(14).jpg', '7th_century_Sri_Kailashnathar_Temple_Kanchipuram_Tamil_Nadu_India_01_(15).jpg'],
    },
    { by: 'McKay Savage', licence: 'CC BY 2.0', files: ['India_-_Kanchipuram_-_013_(1885556915).jpg'] },
    { by: 'injamaven', licence: 'CC BY 3.0', files: ['Kiratarjuna.jpg', 'Bhikshatana_siva.JPG'] },
    { by: 'Kesavan Muthuvel', licence: 'CC BY-SA 3.0', files: ['Dancing_Shiva,Kailasanatha_Temple.png', 'Lord_Narshima,Kailasanatha_Temple.png'] },
    { by: 'Rsp3282', licence: 'CC BY-SA 3.0', files: ['Kailasanathar_temple_bull.JPG'] },
    { by: 'SivaSankar Ramalingam', licence: 'CC BY-SA 3.0', files: ['Kailash_Temple_9.JPG'] },
    { by: 'Charlottetreesa', licence: 'CC BY-SA 4.0', files: ['Kailasanathar_Temple_13.jpg'] },
    { by: 'RameshM', licence: 'CC BY-SA 4.0', files: ['Kailasanathar_Temple_and_Simma_pillar_of_nanthi_mandapam.jpg'] },
    { by: 'Ravichandran KP', licence: 'CC BY-SA 4.0', files: ['Jyeshta_in_East_Niche,_North_wall,_Kailasanathar_Temple,_Kanchipuram.jpg'] },
  ],
}
