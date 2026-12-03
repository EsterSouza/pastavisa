/**
 * Listas do formulário próprio da Pasta Personalizada, tiradas do protótipo v2
 * (`docs/formulario-proprio/prototipo-formulario-v2.html`) com os ajustes de
 * 30/11 (seção 3.9 do handoff do formulário). A tela do PV-037 e as pendências
 * calculadas no servidor leem daqui, para as duas nunca divergirem.
 */

export const ATIVIDADES = [
  "ILPI",
  "Clínica/Centro de Estética",
  "Salão/Estúdio de embelezamento",
  "Consultório de saúde",
  "Clínica de saúde em geral, exceto odontologia",
  "Outra",
];

export const ATIVIDADE_EMBELEZAMENTO = "Salão/Estúdio de embelezamento";

/** Região: só as caixas; "quais regiões" é facultativo desde 30/11. */
export const REGIOES = ["Facial", "Corporal", "Capilar", "Íntima"];

/** Via: facultativa, pode marcar mais de uma (30/11). */
export const VIAS = [
  "Não se aplica",
  "Tópica",
  "Oral",
  "Intradérmica",
  "Subcutânea",
  "Intramuscular",
  "Intravenosa",
  "Intraóssea",
  "Vaginal",
  "Anal ou retal",
  "Outra",
];

export const AMBIENTES = [
  "Recepção ou espera",
  "Sala de atendimento",
  "Consultório",
  "Banheiro",
  "Copa",
  "DML",
  "Expurgo",
  "Sala de esterilização",
  "Abrigo de resíduos",
  "Área externa",
];

export const CATALOGO_SERVICOS = [
  "Limpeza de pele", "Dermaplaning", "Peeling químico", "Peeling físico (microdermoabrasão)",
  "Peeling ultrassônico", "Microagulhamento e drug delivery", "Radiofrequência",
  "Radiofrequência microagulhada", "Ultrassom estético", "HIFU (ultrassom micro e macrofocado)",
  "Jato de plasma", "LEDterapia e fotobiomodulação", "Laser de túlio 1927 nm", "Depilação a laser",
  "Depilação a luz pulsada", "Epilação com cera", "Criolipólise", "Endermoterapia e vacuoterapia",
  "Corrente russa e eletroestimulação", "Drenagem linfática", "Massagem modeladora",
  "Massagem relaxante e terapêutica", "Ventosaterapia", "Gessoterapia", "Carboxiterapia",
  "Hidrolipoclasia não aspirativa", "Lipo enzimática", "Mesoterapia e intradermoterapia",
  "Terapia capilar", "Toxina botulínica", "Preenchimento com ácido hialurônico", "Rinomodelação",
  "Bioestimulador de colágeno", "Skinbooster", "Fios de PDO", "Harmonização glútea",
  "PEIM (escleroterapia com glicose)", "Aplicação de enzimas", "Coleta e processamento de PRP e PRF",
  "Ozonioterapia", "Ninfomodelação sem cortes", "Clareamento íntimo", "Inserção de DIU",
  "Inserção de implante contraceptivo", "Administração de medicamentos",
  "Avaliação e tratamento de feridas", "Coleta de material biológico", "Consulta de enfermagem",
  "Micropigmentação", "Design de sobrancelhas", "Extensão de cílios", "Lash lifting",
  "Manicure e pedicure", "Auriculoterapia",
];

/** Serviços de saúde: somem do catálogo quando a atividade é embelezamento. */
export const SERVICOS_SAUDE = new Set([
  "Microagulhamento e drug delivery", "Radiofrequência microagulhada", "Jato de plasma",
  "Laser de túlio 1927 nm", "Carboxiterapia", "Hidrolipoclasia não aspirativa", "Lipo enzimática",
  "Mesoterapia e intradermoterapia", "Toxina botulínica", "Preenchimento com ácido hialurônico",
  "Rinomodelação", "Bioestimulador de colágeno", "Skinbooster", "Fios de PDO", "Harmonização glútea",
  "PEIM (escleroterapia com glicose)", "Aplicação de enzimas", "Coleta e processamento de PRP e PRF",
  "Ozonioterapia", "Ninfomodelação sem cortes", "Clareamento íntimo", "Inserção de DIU",
  "Inserção de implante contraceptivo", "Administração de medicamentos",
  "Avaliação e tratamento de feridas", "Coleta de material biológico", "Consulta de enfermagem",
]);
