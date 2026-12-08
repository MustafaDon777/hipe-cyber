const opts = (list) => list.map((label) => ({ value: label, label }));

export const campusOptions = opts([
    "Baruch College",
    "Borough of Manhattan Community College",
    "Bronx Community College",
    "Brooklyn College",
    "City College of New York",
    "College of Staten Island",
    "CUNY School of Professional Studies",
    "Guttman Community College",
    "Graduate Center, CUNY",
    "Hostos Community College",
    "Hunter College",
    "John Jay College of Criminal Justice",
    "Kingsborough Community College",
    "LaGuardia Community College",
    "Lehman College",
    "Medgar Evers College",
    "New York City College of Technology",
    "Queens College",
    "Queensborough Community College",
    "York College",
    "Not at CUNY",
]);

const fields = [
    "Accounting", "Anthropology", "Architecture", "Art", "Biochemistry", "Biology", "Biomedical Engineering",
    "Business Administration", "Chemical Engineering", "Chemistry", "Civil Engineering", "Communications",
    "Computer Engineering", "Computer Science", "Criminal Justice", "Cybersecurity", "Data Science", "Dentistry",
    "Design", "Economics", "Education", "Electrical Engineering", "English", "Entrepreneurship",
    "Environmental Science", "Finance", "Fine Arts", "Graphic Design", "Health Sciences", "History",
    "Hospitality Management", "Human Resources", "Industrial Engineering", "Information Systems",
    "Information Technology", "International Relations", "Journalism", "Law", "Linguistics", "Management",
    "Marketing", "Mathematics", "Mechanical Engineering", "Medicine", "Music", "Nursing", "Philosophy", "Physics",
    "Political Science", "Psychology", "Sociology", "Other",
];

export const majorOptions = opts(fields);
export const minorOptions = opts(fields);

export const industryOptions = opts([
    "Banking and Financial Services", "Government and Defense", "Healthcare", "Information Technology",
    "Energy and Utilities", "Education", "Telecommunications", "Retail and E-commerce",
    "Transportation and Logistics", "Insurance", "Manufacturing", "Legal Services", "Media and Entertainment",
    "Consulting Services", "Aerospace", "Nonprofit Organizations", "Pharmaceuticals", "Cloud Services",
    "Cybersecurity Firms", "Agriculture and Food Processing", "Hospitality and Tourism", "Automotive Industry",
    "Real Estate", "Research and Development", "Other",
]);

export const careerGoalOptions = [
    { value: "Internship", label: "Looking for an internship" },
    { value: "First-role", label: "Looking for my first role" },
    { value: "Switch", label: "Switching careers" },
    { value: "Learning", label: "Just learning for now" },
];

export const statusOptions = opts(["Student", "Intern", "New-Grad", "Professional", "Senior Professional"]);

export const experienceOptions = [
    { value: "None", label: "None — no hands-on experience yet" },
    { value: "Beginner", label: "Beginner — a few projects or courses" },
    { value: "Intermediate", label: "Intermediate — applied skills on real projects" },
    { value: "Advanced", label: "Advanced — professional experience" },
];

export const knowledgeOptions = [
    { value: "None", label: "None — just getting started" },
    { value: "Beginner", label: "Beginner — learning the basics" },
    { value: "Intermediate", label: "Intermediate — I know most core concepts" },
    { value: "Advanced", label: "Advanced — strong in several areas" },
];

export const familiarityOptions = [
    { value: "None", label: "Not familiar" },
    { value: "Some", label: "Somewhat — learned a few basics" },
    { value: "Familiar", label: "Familiar — used tools or studied concepts" },
    { value: "Very-Familiar", label: "Very familiar — hands-on security experience" },
];

export const interestOptions = [
    { value: "network-security", label: "Network Security" },
    { value: "cloud-security", label: "Cloud Security" },
    { value: "application-security", label: "Application Security" },
    { value: "information-security", label: "Information Security" },
    { value: "grc", label: "GRC" },
    { value: "soc", label: "Security Operations (SOC)" },
    { value: "incident-response", label: "Incident Response" },
    { value: "threat-hunting", label: "Threat Hunting" },
    { value: "penetration-testing", label: "Pen Testing / Ethical Hacking" },
    { value: "red-team", label: "Red Team" },
    { value: "blue-team", label: "Blue Team" },
    { value: "digital-forensics", label: "Digital Forensics" },
    { value: "iam", label: "Identity & Access Management" },
    { value: "cryptography", label: "Cryptography" },
    { value: "malware-analysis", label: "Malware Analysis" },
    { value: "endpoint-security", label: "Endpoint Security" },
    { value: "vulnerability-management", label: "Vulnerability Management" },
    { value: "devsecops", label: "DevSecOps" },
    { value: "iot-security", label: "IoT Security" },
    { value: "policy-strategy", label: "Policy & Strategy" },
];

export const certOptions = [
    { value: "comptia-a-plus", label: "CompTIA A+" },
    { value: "comptia-network-plus", label: "CompTIA Network+" },
    { value: "comptia-security-plus", label: "CompTIA Security+" },
    { value: "comptia-cysa-plus", label: "CompTIA CySA+" },
    { value: "comptia-pentest-plus", label: "CompTIA PenTest+" },
    { value: "comptia-casp-plus", label: "CompTIA CASP+" },
    { value: "cisco-ccna", label: "Cisco CCNA" },
    { value: "cisco-ccnp-security", label: "Cisco CCNP Security" },
    { value: "certified-ethical-hacker", label: "CEH" },
    { value: "giac-security-essentials", label: "GIAC GSEC" },
    { value: "giac-certified-incident-handler", label: "GIAC GCIH" },
    { value: "giac-penetration-tester", label: "GIAC GPEN" },
    { value: "giac-certified-forensic-analyst", label: "GIAC GCFA" },
    { value: "giac-certified-forensic-examiner", label: "GIAC GCFE" },
    { value: "giac-reverse-engineering-malware", label: "GIAC GREM" },
    { value: "giac-exploit-researcher-advanced-penetration-tester", label: "GIAC GXPN" },
    { value: "giac-security-leadership", label: "GIAC GSLC" },
    { value: "systems-security-professional", label: "CISSP" },
    { value: "certified-information-security-manager", label: "CISM" },
    { value: "certified-information-systems-auditor", label: "CISA" },
    { value: "certified-in-risk-information-systems-control", label: "CRISC" },
    { value: "certified-cloud-security-professional", label: "CCSP" },
    { value: "certified-authorization-professional", label: "CAP" },
    { value: "certified-data-privacy-solutions-engineer", label: "CDPSE" },
    { value: "offensive-security-certified-professional", label: "OSCP" },
    { value: "offensive-security-web-expert", label: "OSWE" },
    { value: "offensive-security-exploitation-expert", label: "OSEE" },
    { value: "ec-council-computer-hacking-forensic-investigator", label: "CHFI" },
    { value: "aws-certified-security-specialty", label: "AWS Security – Specialty" },
    { value: "azure-security-engineer", label: "Azure Security Engineer" },
];

export const labelFor = (options, value) => options.find((o) => o.value === value)?.label || value;
