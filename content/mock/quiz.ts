import type { QuizDefinition } from '@/lib/api/schemas/discovery';

/**
 * PROVISIONAL — owner: Vivimoon. What the quiz read returns in the mock (spec #365): the three
 * questions as the frames write them (section `1094:5700`, `1095:15048`, `1095:15129`). Each answer
 * is a set of the Listing's filters, by the ids the Listing read returns; "Lens không độ" and
 * "Lens cận" narrow nothing. The dots are the section's colour swatches as drawn.
 */
export const quiz: QuizDefinition = {
  questions: [
    {
      id: 'power',
      prompt: { vi: 'Bạn tìm lens không độ hay lens cận?', en: 'Are you looking for plano or prescription lenses?' },
      options: [
        { id: 'plano', label: { vi: 'Lens không độ', en: 'Plano lenses' }, filters: [] },
        { id: 'myopia', label: { vi: 'Lens cận', en: 'Prescription lenses' }, filters: [] },
      ],
    },
    {
      id: 'tone',
      prompt: { vi: 'Bạn tìm lens tông màu gì?', en: 'Which colour tone are you after?' },
      options: [
        {
          id: 'brown-black',
          label: { vi: 'Nâu, đen', en: 'Brown, black' },
          filters: [{ group: 'color', option: 'brown' }, { group: 'color', option: 'black' }],
          swatches: ['#000000', '#7b553a'],
        },
        { id: 'gray', label: { vi: 'Xám', en: 'Gray' }, filters: [{ group: 'color', option: 'gray' }], swatches: ['#999999'] },
        {
          id: 'vivid',
          label: { vi: 'Nổi bật', en: 'Standout' },
          filters: [{ group: 'color', option: 'vivid' }],
          swatches: ['#eeb676', '#8dbf7b', '#8abee6'],
        },
        { id: 'clear', label: { vi: 'Không màu', en: 'Clear' }, filters: [{ group: 'color', option: 'clear' }], swatches: ['#ffffff'] },
      ],
    },
    {
      id: 'duration',
      prompt: { vi: 'Bạn tìm lens có hạn sử dụng bao lâu?', en: 'How long should your lenses last?' },
      options: [
        { id: 'daily', label: { vi: 'Lens ngày', en: 'Daily lenses' }, filters: [{ group: 'replacement', option: 'daily' }] },
        { id: 'monthly', label: { vi: 'Lens tháng', en: 'Monthly lenses' }, filters: [{ group: 'replacement', option: 'monthly' }] },
      ],
    },
  ],
};
