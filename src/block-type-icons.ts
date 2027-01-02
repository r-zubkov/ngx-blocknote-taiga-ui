import {type DefaultBlockTypeItem} from '@blocknote/core';
import {type DefaultSuggestionItem} from '@blocknote/core/extensions';
import {
  LucideAudioLines,
  LucideCode,
  LucideFile,
  LucideHeading1,
  LucideHeading2,
  LucideHeading3,
  LucideHeading4,
  LucideHeading5,
  LucideHeading6,
  LucideImage,
  LucideList,
  LucideListChecks,
  LucideListCollapse,
  LucideListOrdered,
  LucideListTree,
  LucideMinus,
  LucidePilcrow,
  LucideQuote,
  LucideTable2,
  LucideVideo,
  type LucideIconData,
} from '@lucide/angular';

export const blockTypeIcons: Record<DefaultBlockTypeItem['key'], LucideIconData> = {
  paragraph: LucidePilcrow.icon,
  heading: LucideHeading1.icon,
  heading_2: LucideHeading2.icon,
  heading_3: LucideHeading3.icon,
  heading_4: LucideHeading4.icon,
  heading_5: LucideHeading5.icon,
  heading_6: LucideHeading6.icon,
  numbered_list: LucideListOrdered.icon,
  bullet_list: LucideList.icon,
  check_list: LucideListChecks.icon,
  toggle_list: LucideListTree.icon,
  toggle_heading: LucideListCollapse.icon,
  toggle_heading_2: LucideListCollapse.icon,
  toggle_heading_3: LucideListCollapse.icon,
  quote: LucideQuote.icon,
};

export const slashMenuIcons: Partial<Record<DefaultSuggestionItem['key'], LucideIconData>> = {
  ...blockTypeIcons,
  code_block: LucideCode.icon,
  divider: LucideMinus.icon,
  table: LucideTable2.icon,
  image: LucideImage.icon,
  video: LucideVideo.icon,
  audio: LucideAudioLines.icon,
  file: LucideFile.icon,
};
