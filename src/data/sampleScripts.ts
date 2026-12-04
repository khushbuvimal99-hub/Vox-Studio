export interface SampleScript {
  id: string;
  title: string;
  category: string;
  description: string;
  text: string;
}

export const SAMPLE_SCRIPTS: SampleScript[] = [
  {
    id: 'dramatic-confrontation',
    title: 'Heated Confrontation: The Broken Oath',
    category: 'Intense Drama & Anger',
    description: 'High stakes confrontation between two former partners, demonstrating fiery anger, cutting betrayal, and vocal bursts.',
    text: `Marcus: Five years, Elena. <sigh> Five years I rotted in that prison while you built an empire with my blueprints!
Elena: Do not pretend you were innocent, Marcus! You made a reckless deal that almost got us all killed!
Marcus: <gasp> A reckless deal?! I did it to keep you safe! And how did you repay me? You locked the door behind you!
Elena: [whisper] I kept you alive. <breath> You think they would have let you walk free if I hadn't made that compromise?
Marcus: I didn't want your compromised pity. I wanted your loyalty!`,
  },
  {
    id: 'romantic-confession',
    title: 'Midnight Paris: A Whispered Confession',
    category: 'Romance & Tenderness',
    description: 'Intimate romance dialogue set on a quiet bridge, demonstrating soft breathy delivery, vulnerability, and romance controls.',
    text: `Astrid: [whisper] Look at the Seine under the lantern light. It feels like the whole world has fallen asleep except for us.
Julian: <breath> Maybe the world knew better than to interrupt this moment.
Astrid: Julian... are you really leaving on the morning train?
Julian: I had a ticket in my coat pocket an hour ago. But looking into your eyes right now... <laugh> I think I already missed it.
Astrid: <sigh> Don't make promises you can't keep.
Julian: [whisper] It's not a promise, Astrid. It's the only truth I have left.`,
  },
  {
    id: 'cyberpunk-podcast',
    title: 'The Neural Wave: AI Secrets Revealed',
    category: 'Podcast & Tech',
    description: 'Brisk, charismatic multi-speaker podcast discussion with backchanneling and humor.',
    text: `Leo: What is up, cyber-explorers! Welcome back to The Neural Wave. I am here with Dr. Morgan Blake!
Morgan: Great to be here, Leo. |yeah| It is wild how fast the voice synthesis models are evolving.
Leo: Seriously! <laugh> Just last year we were listening to robotic monotone voices, and now they have breathing, whispers, and raw emotion!
Morgan: Exactly. |mhm| When you hear an AI voice gasp or chuckle, your brain instantly recognizes it as human empathy.`,
  },
  {
    id: 'fantasy-elder-quest',
    title: 'The Vault of Aethelgard: The Elder Warning',
    category: 'Epic Fantasy & Adventure',
    description: 'A deep-voiced wise elder warns an ambitious young adventurer about the perilous ruins.',
    text: `Arthur: Tread lightly, Chloe. The stones beneath your boots remember the blood of emperors.
Chloe: I didn't cross the Shimmering Peaks to turn back because of dusty ghost stories, Arthur!
Arthur: <sigh> Courage is commendable, child. But arrogance is the swiftest blade that cuts down heroes.
Chloe: Then watch me prove you wrong. When I open that vault, we'll rewrite history together!
Arthur: [whisper] May the ancient spirits have mercy on your fiery spirit.`,
  },
];
