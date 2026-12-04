const mappings = {
    "1.1": {
        "Name": "Volume 1, Issue 1, January 2021",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1638014290/Cont01-01_fawdyr.pdf"
    },
    "1.2": {
        "Name": "Volume 1, Issue 2, April 2021",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1638014301/Cont01-02_jfwnkg.pdf"
    },
    "1.3": {
        "Name": "Volume 1, Issue 3, July 2021",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1643894522/Cont01-03_akoscw.pdf"
    },
    "1.4": {
        "Name": "Volume 1, Issue 4, October 2021",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1646230486/Cont01-04_eqqyvp.pdf"
    },
    "2.1": {
        "Name": "Volume 2, Issue 1, January 2022",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1649263119/Cont_2-1-ver_wzbibn.pdf"
    },
    "2.2": {
        "Name": "Volume 2, Issue 2, April 2022",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1649307980/Cont_2-2_Updated-Version_euchia.pdf"
    },
    "2.3": {
        "Name": "Volume 2, Issue 3, July 2022",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1658484561/Cont02-03_tun7dl.pdf"
    },
    "2.4": {
        "Name": "Volume 2, Issue 4, October 2022",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1676133755/Cont02-04_a1rjaf.pdf"
    },
    "3.1": {
        "Name": "Volume 3, Issue 1, January 2023",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1682061082/Cont03-01_y3gwpg.pdf"
    },
    "3.2": {
        "Name": "Volume 3, Issue 2, April 2023",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1690291225/Cont03-02_afmceh.pdf"
    },
    "3.3": {
        "Name": "Volume 3, Issue 3, July 2023",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1694499588/Cont03-03-new_ixtlgh.pdf"
    },
    "3.4": {
        "Name": "Volume 3, Issue 4, October 2023",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1703322699/Cont_V3_4_sxf0vp.pdf"
    },
    "4.1": {
        "Name": "Volume 4, Issue 1, January 2024",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1715776347/Cont_V4_1_1_dvfllk.pdf"
    },
    "4.2": {
        "Name": "Volume 4, Issue 2, April 2024",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1716821492/Cont_V4_2_jgkrx9.pdf"
    },
    "4.3": {
        "Name": "Volume 4, Issue 3, July 2024",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1728701155/Cont_V43_byamne.pdf"
    },
    "4.4": {
        "Name": "Volume 4, Issue 4, October 2024",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1736086184/Cont_V44_xr3qdw.pdf"
     },
    "5.1": {
        "Name": "Volume 5, Issue 1, January 2025",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1746576210/Cont_V51_vfko8b.pdf"
    },
    "5.2": {
        "Name": "Volume 5, Issue 2, April 2025",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1763534306/Cont_V52_b6vpte.pdf"
       
    },
    "5.3": {
        "Name": "Volume 5, Issue 3, July 2025",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1771144284/Cont_V5_3-new_b1avar.pdf"
    },
    "5.4": {
        "Name": "Volume 5, Issue 4, October 2025",
        "Contents": "https://res.cloudinary.com/jisst/image/upload/v1786543928/Cont_V5_4_ojqs1k.pdf"
    }
}

export interface VolumeTreeNode {
    name: string;
    route?: string;
    volIssue?: string;
    children?: VolumeTreeNode[];
}

export interface ArchiveEntry {
    label: string;
    period?: string;
    volIssue: string;
}

export interface ArchiveYearGroup {
    year: number;
    volume: number;
    heading: string;
    entries: ArchiveEntry[];
}

export interface UploadVolumeOption {
    value: string;
    label: string;
    year: number;
    volume: number;
    issue?: number;
}

const BASE_VOLUME_YEAR = 2020;
const FIRST_YEAR = 2021;
const FIRST_SINGLE_VOLUME_YEAR = 2026;
const ISSUE_PERIODS = [
    'January to March',
    'April to June',
    'July to September',
    'October to December'
];

export function getVolumeTreeData(currentYear: number = new Date().getFullYear()): VolumeTreeNode[] {
    const endYear = Math.max(FIRST_SINGLE_VOLUME_YEAR, currentYear);
    const nodes: VolumeTreeNode[] = [];

    for (let year = FIRST_YEAR; year <= endYear; year++) {
        const volume = year - BASE_VOLUME_YEAR;
        if (year < FIRST_SINGLE_VOLUME_YEAR) {
            nodes.push({
                name: String(year),
                children: [1, 2, 3, 4].map(issue => ({
                    name: `Volume ${volume}, Issue ${issue}`,
                    route: '/articles',
                    volIssue: `${volume}.${issue}`
                }))
            });
        } else {
            nodes.push({
                name: String(year),
                children: [
                    {
                        name: `Volume ${volume}`,
                        route: '/articles',
                        volIssue: String(volume)
                    }
                ]
            });
        }
    }

    nodes.push({
        name: 'Special Issues',
        children: [
            { name: 'Published', route: '/specialissues', volIssue: 'Published' },
            { name: 'Open', route: '/specialissues', volIssue: 'Open' }
        ]
    });

    return nodes;
}

export function getArchiveYears(currentYear: number = new Date().getFullYear()): ArchiveYearGroup[] {
    const endYear = Math.max(FIRST_SINGLE_VOLUME_YEAR, currentYear);
    const groups: ArchiveYearGroup[] = [];

    for (let year = endYear; year >= FIRST_YEAR; year--) {
        const volume = year - BASE_VOLUME_YEAR;
        if (year >= FIRST_SINGLE_VOLUME_YEAR) {
            groups.push({
                year,
                volume,
                heading: `Volume ${volume} || ${year}`,
                entries: [
                    {
                        label: `Volume ${volume}`,
                        period: `January to December ${year}`,
                        volIssue: String(volume)
                    }
                ]
            });
        } else {
            groups.push({
                year,
                volume,
                heading: `Volume ${volume} || ${year}`,
                entries: [1, 2, 3, 4].map((issue, idx) => ({
                    label: `Volume ${volume} | Issue ${issue}`,
                    period: ISSUE_PERIODS[idx],
                    volIssue: `${volume}.${issue}`
                }))
            });
        }
    }

    return groups;
}

export function getUploadVolumeOptions(currentYear: number = new Date().getFullYear()): UploadVolumeOption[] {
    const endYear = Math.max(FIRST_SINGLE_VOLUME_YEAR, currentYear);
    const options: UploadVolumeOption[] = [];

    for (let year = endYear; year >= FIRST_SINGLE_VOLUME_YEAR; year--) {
        const volume = year - BASE_VOLUME_YEAR;
        options.push({
            value: String(volume),
            label: `Volume ${volume} (${year})`,
            year,
            volume
        });
    }

    for (let year = FIRST_SINGLE_VOLUME_YEAR - 1; year >= FIRST_YEAR; year--) {
        const volume = year - BASE_VOLUME_YEAR;
        for (let issue = 4; issue >= 1; issue--) {
            options.push({
                value: `${volume}.${issue}`,
                label: `Volume ${volume}, Issue ${issue} (${year})`,
                year,
                volume,
                issue
            });
        }
    }

    return options;
}

export function getVolumeDisplayName(volIssue: string): string {
    if (!volIssue) {
        return '';
    }
    const key = String(volIssue).trim();
    if (mappings[key] && mappings[key].Name) {
        return mappings[key].Name;
    }
    const parts = key.split('.');
    const volumeNum = parseInt(parts[0], 10);
    if (!isNaN(volumeNum) && volumeNum >= FIRST_SINGLE_VOLUME_YEAR - BASE_VOLUME_YEAR) {
        const year = BASE_VOLUME_YEAR + volumeNum;
        return `Volume ${volumeNum}, ${year}`;
    }
    return `Volume ${key}`;
}

export function getVolumeContentsUrl(volIssue: string): string | null {
    if (!volIssue) {
        return null;
    }
    const key = String(volIssue).trim();
    return (mappings[key] && mappings[key].Contents) || null;
}

export default mappings;

