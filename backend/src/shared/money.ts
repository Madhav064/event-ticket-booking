const PAISE_PER_RUPEE = 100;

/** The API speaks rupees (1499.5); storage and arithmetic use whole paise (149950). */
export const toPaise = (rupees: number): number => Math.round(rupees * PAISE_PER_RUPEE);

export const toRupees = (paise: number): number => paise / PAISE_PER_RUPEE;
