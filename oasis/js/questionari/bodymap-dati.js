// BODY MAP · dizionario anatomico, geometria e codifica (versione bodymap-2.0, figura maschile).
//
// PRINCIPIO (brief del 08/12/2026): massima precisione anatomica per lo staff, minima fatica per l'atleta.
// - L'atleta tocca la figura: il primo tocco ingrandisce la parte del corpo, il secondo sceglie la zona.
//   Vede solo nomi semplici («Coscia davanti, in alto»), mai elenchi di muscoli.
// - Il sistema registra da solo: regione, sottoregione (nome anatomico), livello, vista, lato, codice univoco.
// - Compatibilità: i 12 DISTRETTI STORICI restano la categoria di confronto. Ogni zona dichiara se la
//   corrispondenza è «certa», «da confermare» (con proposta), «da decidere» (più ipotesi) o «nessuna»
//   (nello storico non esiste una categoria: braccia, torace, addome, stinco). Solo le «certe» scrivono
//   il valore storico. Nessuna corrispondenza ambigua è stata inventata (docs/BODY_MAP.md).
//
// Coordinate: viewBox 0 0 200 480, asse del corpo x = 100. Le zone si descrivono per la METÀ DESTRA
// DELL'IMMAGINE (x ≥ 100) e si specchiano. Vista ANTERIORE: metà destra dell'immagine = lato SX del giocatore;
// vista POSTERIORE: metà destra = lato DX. Le celle seguono i contorni della sagoma (cosce, gambe, braccia):
// i confini interni sono frazioni tra contorno mediale e laterale, quelli esterni vanno oltre la sagoma
// e la figura li ritaglia. Una prova controlla che ogni punto del corpo stia in UNA sola zona.

// (01/01/2027) nomi che vede il giocatore anche in spagnolo (es), tedesco (de) e francese (fr); i nomi anatomici per lo staff restano it/en.
// (02/01/2027) e in portoghese del Portogallo (pt).
const L = (it, en, es, de, fr, pt) => (es === undefined ? { it, en } : { it, en, es, de, fr, pt });
export const VERSIONE_BODYMAP = 'bodymap-2.0';
export const VIEWBOX = [0, 0, 200, 480];
export const SEPARATORE_STORICO = ', ';             // verificato nel foglio Wellness: «Ginocchio Sx - L Knee, Quad Dx»
export const VALORE_NESSUNA_ZONA = 'Nulla - Nothing'; // valore storico quando la risposta è «No»

// --- 12 DISTRETTI STORICI: testi identici alla vecchia pagina e al Database (copia verificata il 07/12/2026).
export const DISTRETTI = [
  { codice: 'TESTA', nome: L('Testa', 'Head', 'Cabeza', 'Kopf', 'Tête', 'Cabeça'), laterale: false, storico: { C: 'Testa - Head' } },
  { codice: 'COLLO', nome: L('Collo', 'Neck', 'Cuello', 'Hals', 'Cou', 'Pescoço'), laterale: false, storico: { C: 'Collo - Neck' } },
  { codice: 'SPALLA', nome: L('Spalla', 'Shoulder', 'Hombro', 'Schulter', 'Épaule', 'Ombro'), laterale: true, storico: { SX: 'Spalla Sx - L Shoulder', DX: 'Spalla Dx - R Shoulder' } },
  { codice: 'SCHIENA_ALTA', nome: L('Schiena alta', 'Upper back', 'Espalda alta', 'Oberer Rücken', 'Haut du dos', 'Parte superior das costas'), laterale: false, storico: { C: 'Schiena alta -Upper Back' } },
  { codice: 'SCHIENA_BASSA', nome: L('Schiena bassa', 'Lower back', 'Espalda baja', 'Unterer Rücken', 'Bas du dos', 'Zona lombar'), laterale: false, storico: { C: 'Schiena bassa - lower back' } },
  { codice: 'ANCA', nome: L('Anca', 'Hip', 'Cadera', 'Hüfte', 'Hanche', 'Anca'), laterale: true, storico: { SX: 'Anca Sx - L Hip', DX: 'Anca Dx - R Hip' } },
  { codice: 'QUAD', nome: L('Quadricipite', 'Quadriceps', 'Cuádriceps', 'Quadrizeps', 'Quadriceps', 'Quadricípite'), laterale: true, storico: { SX: 'Quad Sx', DX: 'Quad Dx' } },
  { codice: 'HAMSTRING', nome: L('Ischiocrurali', 'Hamstrings', 'Isquiotibiales', 'Oberschenkelrückseite', 'Ischio-jambiers', 'Isquiotibiais'), laterale: true, storico: { SX: 'Hamstring Sx', DX: 'Hamstring Dx' } },
  { codice: 'GINOCCHIO', nome: L('Ginocchio', 'Knee', 'Rodilla', 'Knie', 'Genou', 'Joelho'), laterale: true, storico: { SX: 'Ginocchio Sx - L Knee', DX: 'Ginocchio Dx - R Knee' } },
  { codice: 'POLPACCIO', nome: L('Polpaccio', 'Calf', 'Gemelo', 'Wade', 'Mollet', 'Gémeo'), laterale: true, storico: { SX: 'Polpaccio Sx - L Calf', DX: 'Polpaccio Dx - R Calf' } },
  { codice: 'CAVIGLIA', nome: L('Caviglia', 'Ankle', 'Tobillo', 'Sprunggelenk', 'Cheville', 'Tornozelo'), laterale: true, storico: { SX: 'Caviglia Sx - L Ankle', DX: 'Caviglia Dx - R Ankle' } },
  { codice: 'PIEDE', nome: L('Piede', 'Foot', 'Pie', 'Fuß', 'Pied', 'Pé'), laterale: true, storico: { SX: 'Piede Sx - L Foot', DX: 'Piede Dx - R Foot' } },
];
// Varianti di scrittura già presenti nello storico (stesso significato): servono solo per leggere i dati vecchi.
export const ALIAS_STORICI = { 'Piede  Dx - R Foot': 'Piede Dx - R Foot' };
export const distretto = (codice) => DISTRETTI.find(d => d.codice === codice);
export const valoreStorico = (codice, lato) => { const d = distretto(codice); return d ? d.storico[d.laterale ? lato : 'C'] ?? null : null; };

// --- REGIONI anatomiche (struttura del brief) e CATEGORIE dell'elenco alternativo (9, linguaggio semplice).
export const REGIONI = {
  TC: L('Testa e collo', 'Head and neck', 'Cabeza y cuello', 'Kopf und Hals', 'Tête et cou', 'Cabeça e pescoço'),
  SP: L('Spalla e cingolo scapolare', 'Shoulder and shoulder girdle', 'Hombro y cintura escapular', 'Schulter und Schultergürtel', 'Épaule et ceinture scapulaire', 'Ombro e cintura escapular'),
  BR: L('Braccio', 'Upper arm', 'Brazo', 'Oberarm', 'Bras', 'Braço'),
  GA: L('Gomito e avambraccio', 'Elbow and forearm', 'Codo y antebrazo', 'Ellbogen und Unterarm', 'Coude et avant-bras', 'Cotovelo e antebraço'),
  PM: L('Polso e mano', 'Wrist and hand', 'Muñeca y mano', 'Handgelenk und Hand', 'Poignet et main', 'Pulso e mão'),
  TA: L('Torace e tronco anteriore', 'Chest and front of trunk', 'Pecho y parte delantera del tronco', 'Brust und vorderer Rumpf', 'Poitrine et avant du tronc', 'Peito e parte da frente do tronco'),
  TP: L('Schiena e tronco posteriore', 'Back and rear of trunk', 'Espalda y parte trasera del tronco', 'Rücken und hinterer Rumpf', 'Dos et arrière du tronc', 'Costas e parte de trás do tronco'),
  BA: L('Bacino e anca', 'Pelvis and hip', 'Pelvis y cadera', 'Becken und Hüfte', 'Bassin et hanche', 'Bacia e anca'),
  CA: L('Coscia anteriore', 'Front of thigh', 'Muslo, parte delantera', 'Oberschenkel vorne', 'Cuisse, avant', 'Coxa, parte da frente'),
  CP: L('Coscia posteriore', 'Back of thigh', 'Muslo, parte trasera', 'Oberschenkel hinten', 'Cuisse, arrière', 'Coxa, parte de trás'),
  CM: L('Coscia mediale', 'Inner thigh', 'Muslo, parte interna', 'Oberschenkel innen', 'Cuisse, intérieur', 'Coxa, parte interna'),
  GI: L('Ginocchio', 'Knee', 'Rodilla', 'Knie', 'Genou', 'Joelho'),
  GN: L('Gamba anteriore e laterale', 'Front and outer lower leg', 'Pierna, parte delantera y externa', 'Unterschenkel vorne und außen', 'Jambe, avant et extérieur', 'Perna, parte da frente e exterior'),
  GP: L('Gamba posteriore', 'Back of lower leg', 'Pierna, parte trasera', 'Unterschenkel hinten', 'Jambe, arrière', 'Perna, parte de trás'),
  CV: L('Caviglia', 'Ankle', 'Tobillo', 'Sprunggelenk', 'Cheville', 'Tornozelo'),
  PD: L('Piede', 'Foot', 'Pie', 'Fuß', 'Pied', 'Pé'),
};
export const CATEGORIE = [
  { id: 'testa_collo', nome: L('Testa e collo', 'Head and neck', 'Cabeza y cuello', 'Kopf und Hals', 'Tête et cou', 'Cabeça e pescoço') },
  { id: 'tronco', nome: L('Tronco', 'Trunk', 'Tronco', 'Rumpf', 'Tronc', 'Tronco') },
  { id: 'spalla_braccio', nome: L('Spalla e braccio', 'Shoulder and arm', 'Hombro y brazo', 'Schulter und Arm', 'Épaule et bras', 'Ombro e braço') },
  { id: 'avambraccio_mano', nome: L('Avambraccio e mano', 'Forearm and hand', 'Antebrazo y mano', 'Unterarm und Hand', 'Avant-bras et main', 'Antebraço e mão') },
  { id: 'anca_bacino', nome: L('Anca e bacino', 'Hip and pelvis', 'Cadera y pelvis', 'Hüfte und Becken', 'Hanche et bassin', 'Anca e bacia') },
  { id: 'coscia', nome: L('Coscia', 'Thigh', 'Muslo', 'Oberschenkel', 'Cuisse', 'Coxa') },
  { id: 'ginocchio', nome: L('Ginocchio', 'Knee', 'Rodilla', 'Knie', 'Genou', 'Joelho') },
  { id: 'gamba', nome: L('Gamba', 'Lower leg', 'Pierna', 'Unterschenkel', 'Jambe', 'Perna') },
  { id: 'caviglia_piede', nome: L('Caviglia e piede', 'Ankle and foot', 'Tobillo y pie', 'Sprunggelenk und Fuß', 'Cheville et pied', 'Tornozelo e pé') },
];
export const LIVELLI = { P: L('terzo prossimale', 'proximal third'), M: L('terzo medio', 'middle third'), D: L('terzo distale', 'distal third') };

// --- SEGMENTI: la parte del corpo che si ingrandisce al primo tocco. box = [x, y, larghezza, altezza]
// per la metà destra dell'immagine (proporzione 2:3 come il riquadro); 'centrale' = stesso box per i due lati.
export const SEGMENTI = {
  testa: { nome: L('Testa', 'Head', 'Cabeza', 'Kopf', 'Tête', 'Cabeça'), centrale: true, box: [70, -2, 60, 90] },
  collo: { nome: L('Collo', 'Neck', 'Cuello', 'Hals', 'Cou', 'Pescoço'), centrale: true, box: [78, 46, 44, 66] },
  spalla: { nome: L('Spalla', 'Shoulder', 'Hombro', 'Schulter', 'Épaule', 'Ombro'), box: [108, 58, 60, 90] },
  braccio: { nome: L('Braccio e gomito', 'Upper arm and elbow', 'Brazo y codo', 'Oberarm und Ellbogen', 'Bras et coude', 'Braço e cotovelo'), box: [118, 116, 60, 90] },
  mano: { nome: L('Avambraccio e mano', 'Forearm and hand', 'Antebrazo y mano', 'Unterarm und Hand', 'Avant-bras et main', 'Antebraço e mão'), box: [124, 198, 64, 96] },
  tronco: { nome: L('Tronco', 'Trunk', 'Tronco', 'Rumpf', 'Tronc', 'Tronco'), centrale: true, box: [50, 88, 100, 150] },
  bacino: { nome: L('Anca e bacino', 'Hip and pelvis', 'Cadera y pelvis', 'Hüfte und Becken', 'Hanche et bassin', 'Anca e bacia'), box: [90, 196, 60, 90] },
  coscia: { nome: L('Coscia', 'Thigh', 'Muslo', 'Oberschenkel', 'Cuisse', 'Coxa'), box: [90, 246, 60, 90] },
  ginocchio: { nome: L('Ginocchio', 'Knee', 'Rodilla', 'Knie', 'Genou', 'Joelho'), box: [98, 330, 44, 66] },
  gamba: { nome: L('Gamba', 'Lower leg', 'Pierna', 'Unterschenkel', 'Jambe', 'Perna'), box: [98, 372, 44, 66] },
  piede: { nome: L('Caviglia e piede', 'Ankle and foot', 'Tobillo y pie', 'Sprunggelenk und Fuß', 'Cheville et pied', 'Tornozelo e pé'), box: [104, 436, 30, 45] },
};
export const ZOOM_INTERO = [-62, -2, 324, 486];

// --- DIZIONARIO DELLE ZONE.
// z(codice, regione, segmento, categoria, nome anatomico, livello, nome per l'atleta, corrispondenza storica)
// corrispondenza: ['certa', DISTRETTO] · ['operativa', DISTRETTO] · ['da_confermare', proposta] · ['da_decidere', [ipotesi…]] · ['nessuna']
//   certa     = la zona sta per intero nel distretto storico, senza dubbi anatomici;
//   operativa = mappatura APPROVATA dall'utente il 08/12/2026 come convenzione di lavoro (non classificazione clinica);
//   le zone senza categoria storica (braccio, avambraccio, mano, torace, addome, gamba anteriore) restano «nessuna» per decisione del 08/12/2026.
const Z = [];
const z = (codice, regione, seg, cat, anat, livello, atleta, corr, extra = {}) =>
  Z.push({ codice, regione, seg, cat, anat: L(...anat), livello, atleta: L(...atleta), corr, ...extra });
const C = { centrale: true };
const certa = (d) => ['certa', d], operativa = (d) => ['operativa', d], nessuna = ['nessuna'];
// (non più usati dopo la decisione del 08/12/2026; restano per eventuali zone future)
const conferma = (d) => ['da_confermare', d], decidere = (...d) => ['da_decidere', d]; void conferma; void decidere;

// TESTA E COLLO
z('TC.FRONTALE', 'TC', 'testa', 'testa_collo', ['Regione frontale', 'Frontal region'], null, ['Fronte', 'Forehead', 'Frente', 'Stirn', 'Front', 'Testa'], certa('TESTA'), C);
z('TC.TEMPORALE', 'TC', 'testa', 'testa_collo', ['Regione temporale', 'Temporal region'], null, ['Tempia', 'Temple', 'Sien', 'Schläfe', 'Tempe', 'Têmpora'], certa('TESTA'));
z('TC.VOLTO', 'TC', 'testa', 'testa_collo', ['Volto', 'Face'], null, ['Viso', 'Face', 'Cara', 'Gesicht', 'Visage', 'Cara'], certa('TESTA'), C);
z('TC.MANDIBOLA', 'TC', 'testa', 'testa_collo', ['Mandibola', 'Mandible'], null, ['Mascella e mento', 'Jaw and chin', 'Mandíbula y barbilla', 'Kiefer und Kinn', 'Mâchoire et menton', 'Maxilar e queixo'], certa('TESTA'), C);
z('TC.VERTICE', 'TC', 'testa', 'testa_collo', ['Testa (vertice e regione parietale)', 'Head (vertex and parietal region)'], null, ['Testa, parte alta', 'Top of the head', 'Parte alta de la cabeza', 'Oberer Kopf', 'Haut de la tête', 'Parte de cima da cabeça'], certa('TESTA'), C);
z('TC.OCCIPITALE', 'TC', 'testa', 'testa_collo', ['Regione occipitale', 'Occipital region'], null, ['Dietro la testa', 'Back of the head', 'Parte trasera de la cabeza', 'Hinterkopf', 'Arrière de la tête', 'Parte de trás da cabeça'], certa('TESTA'), C);
z('TC.COLLO_ANT', 'TC', 'collo', 'testa_collo', ['Collo anteriore', 'Anterior neck'], null, ['Collo, davanti', 'Front of the neck', 'Cuello, delante', 'Hals vorne', 'Cou, devant', 'Pescoço, à frente'], certa('COLLO'), C);
z('TC.CERV_LAT', 'TC', 'collo', 'testa_collo', ['Regione cervicale laterale', 'Lateral cervical region'], null, ['Collo, di lato', 'Side of the neck', 'Cuello, lateral', 'Hals seitlich', 'Cou, côté', 'Pescoço, de lado'], certa('COLLO'));
z('TC.COLLO_POST', 'TC', 'collo', 'testa_collo', ['Collo posteriore (regione cervicale posteriore)', 'Posterior neck (posterior cervical region)'], null, ['Collo, dietro', 'Back of the neck', 'Cuello, detrás', 'Nacken', 'Nuque', 'Pescoço, atrás'], certa('COLLO'), C);
// SPALLA E CINGOLO SCAPOLARE
z('SP.CLAVICOLARE', 'SP', 'spalla', 'spalla_braccio', ['Regione clavicolare', 'Clavicular region'], null, ['Clavicola', 'Collarbone', 'Clavícula', 'Schlüsselbein', 'Clavicule', 'Clavícula'], operativa('SPALLA'));
z('SP.ACROMIALE', 'SP', 'spalla', 'spalla_braccio', ['Regione acromiale', 'Acromial region'], null, ['Punta della spalla', 'Top of the shoulder', 'Punta del hombro', 'Schulterspitze', 'Haut de l\'épaule', 'Ponta do ombro'], certa('SPALLA'));
z('SP.ANTERIORE', 'SP', 'spalla', 'spalla_braccio', ['Spalla anteriore', 'Anterior shoulder'], null, ['Spalla, davanti', 'Front of the shoulder', 'Hombro, delante', 'Schulter vorne', 'Épaule, devant', 'Ombro, à frente'], certa('SPALLA'));
z('SP.LATERALE', 'SP', 'spalla', 'spalla_braccio', ['Spalla laterale (regione deltoidea)', 'Lateral shoulder (deltoid region)'], null, ['Spalla, di lato', 'Side of the shoulder', 'Hombro, lateral', 'Schulter seitlich', 'Épaule, côté', 'Ombro, de lado'], certa('SPALLA'));
z('SP.POSTERIORE', 'SP', 'spalla', 'spalla_braccio', ['Spalla posteriore', 'Posterior shoulder'], null, ['Spalla, dietro', 'Back of the shoulder', 'Hombro, detrás', 'Schulter hinten', 'Épaule, derrière', 'Ombro, atrás'], certa('SPALLA'));
z('SP.SCAPOLARE', 'SP', 'tronco', 'tronco', ['Regione scapolare', 'Scapular region'], null, ['Scapola', 'Shoulder blade', 'Omóplato', 'Schulterblatt', 'Omoplate', 'Omoplata'], operativa('SCHIENA_ALTA'));
// BRACCIO
z('BR.ANTERIORE', 'BR', 'braccio', 'spalla_braccio', ['Braccio anteriore (bicipite brachiale)', 'Anterior upper arm (biceps brachii)'], null, ['Braccio, davanti', 'Front of the upper arm', 'Brazo, delante', 'Oberarm vorne', 'Bras, devant', 'Braço, à frente'], nessuna);
z('BR.POSTERIORE', 'BR', 'braccio', 'spalla_braccio', ['Braccio posteriore (tricipite brachiale)', 'Posterior upper arm (triceps brachii)'], null, ['Braccio, dietro', 'Back of the upper arm', 'Brazo, detrás', 'Oberarm hinten', 'Bras, derrière', 'Braço, atrás'], nessuna);
// GOMITO E AVAMBRACCIO
z('GA.GOMITO_ANT', 'GA', 'braccio', 'avambraccio_mano', ['Gomito anteriore', 'Anterior elbow'], null, ['Piega del gomito', 'Inside of the elbow', 'Pliegue del codo', 'Ellenbeuge', 'Pli du coude', 'Dobra do cotovelo'], nessuna);
z('GA.GOMITO_POST', 'GA', 'braccio', 'avambraccio_mano', ['Gomito posteriore', 'Posterior elbow'], null, ['Punta del gomito', 'Point of the elbow', 'Punta del codo', 'Ellbogenspitze', 'Pointe du coude', 'Ponta do cotovelo'], nessuna);
z('GA.AVAMBR_ANT', 'GA', 'mano', 'avambraccio_mano', ['Avambraccio anteriore (regione flessoria)', 'Anterior forearm (flexor region)'], null, ['Avambraccio, lato del palmo', 'Forearm, palm side', 'Antebrazo, lado de la palma', 'Unterarm, Handflächenseite', 'Avant-bras, côté paume', 'Antebraço, lado da palma'], nessuna);
z('GA.AVAMBR_POST', 'GA', 'mano', 'avambraccio_mano', ['Avambraccio posteriore (regione estensoria)', 'Posterior forearm (extensor region)'], null, ['Avambraccio, lato del dorso', 'Forearm, back side', 'Antebrazo, lado del dorso', 'Unterarm, Handrückenseite', 'Avant-bras, côté dos de la main', 'Antebraço, lado das costas da mão'], nessuna);
// POLSO E MANO
z('PM.POLSO', 'PM', 'mano', 'avambraccio_mano', ['Polso', 'Wrist'], null, ['Polso', 'Wrist', 'Muñeca', 'Handgelenk', 'Poignet', 'Pulso'], nessuna);
z('PM.PALMO', 'PM', 'mano', 'avambraccio_mano', ['Palmo della mano (regione metacarpale palmare)', 'Palm (palmar metacarpal region)'], null, ['Palmo della mano', 'Palm of the hand', 'Palma de la mano', 'Handfläche', 'Paume de la main', 'Palma da mão'], nessuna);
z('PM.POLLICE', 'PM', 'mano', 'avambraccio_mano', ['Pollice', 'Thumb'], null, ['Pollice', 'Thumb', 'Pulgar', 'Daumen', 'Pouce', 'Polegar'], nessuna);
z('PM.DORSO', 'PM', 'mano', 'avambraccio_mano', ['Dorso della mano (regione metacarpale dorsale)', 'Back of the hand (dorsal metacarpal region)'], null, ['Dorso della mano', 'Back of the hand', 'Dorso de la mano', 'Handrücken', 'Dos de la main', 'Costas da mão'], nessuna);
z('PM.DITA', 'PM', 'mano', 'avambraccio_mano', ['Dita della mano', 'Fingers'], null, ['Dita della mano', 'Fingers', 'Dedos de la mano', 'Finger', 'Doigts', 'Dedos da mão'], nessuna);
// TORACE E TRONCO ANTERIORE
z('TA.STERNALE', 'TA', 'tronco', 'tronco', ['Regione sternale', 'Sternal region'], null, ['Centro del petto (sterno)', 'Middle of the chest (breastbone)', 'Centro del pecho (esternón)', 'Brustmitte (Brustbein)', 'Milieu de la poitrine (sternum)', 'Centro do peito (esterno)'], nessuna, C);
z('TA.PETTORALE', 'TA', 'tronco', 'tronco', ['Regione pettorale (grande pettorale)', 'Pectoral region (pectoralis major)'], null, ['Petto', 'Chest', 'Pecho', 'Brust', 'Poitrine', 'Peito'], nessuna);
z('TA.COSTALE', 'TA', 'tronco', 'tronco', ['Regione costale', 'Costal region'], null, ['Costole', 'Ribs', 'Costillas', 'Rippen', 'Côtes', 'Costelas'], nessuna);
z('TA.ADD_SUP', 'TA', 'tronco', 'tronco', ['Regione addominale superiore', 'Upper abdominal region'], null, ['Pancia, in alto', 'Upper belly', 'Abdomen, parte alta', 'Oberbauch', 'Haut du ventre', 'Barriga, em cima'], nessuna);
z('TA.ADD_INF', 'TA', 'tronco', 'tronco', ['Regione addominale inferiore', 'Lower abdominal region'], null, ['Pancia, in basso', 'Lower belly', 'Abdomen, parte baja', 'Unterbauch', 'Bas du ventre', 'Barriga, em baixo'], nessuna);
z('TA.ADD_LAT', 'TA', 'tronco', 'tronco', ['Regione laterale addominale (obliqui)', 'Lateral abdominal region (obliques)'], null, ['Fianco', 'Side of the belly', 'Costado', 'Flanke', 'Flanc', 'Flanco'], nessuna);
z('TA.INGUINALE', 'TA', 'bacino', 'anca_bacino', ['Regione inguinale', 'Inguinal region'], null, ['Inguine', 'Groin', 'Ingle', 'Leiste', 'Aine', 'Virilha'], operativa('ANCA'));
// SCHIENA E TRONCO POSTERIORE
z('TP.TRAPEZIO_SUP', 'TP', 'spalla', 'spalla_braccio', ['Trapezio superiore', 'Upper trapezius'], null, ['Tra collo e spalla, dietro', 'Between neck and shoulder, back', 'Entre cuello y hombro, detrás', 'Zwischen Hals und Schulter, hinten', 'Entre cou et épaule, derrière', 'Entre pescoço e ombro, atrás'], operativa('SPALLA'));
z('TP.INTERSCAPOLARE', 'TP', 'tronco', 'tronco', ['Regione interscapolare (dorsale superiore, paravertebrale)', 'Interscapular region (upper thoracic, paraspinal)'], null, ['Tra le scapole', 'Between the shoulder blades', 'Entre los omóplatos', 'Zwischen den Schulterblättern', 'Entre les omoplates', 'Entre as omoplatas'], certa('SCHIENA_ALTA'));
z('TP.PARAV_DORSALE', 'TP', 'tronco', 'tronco', ['Regione paravertebrale dorsale media', 'Mid-thoracic paraspinal region'], null, ['Schiena a metà, vicino alla colonna', 'Mid-back, next to the spine', 'Mitad de la espalda, junto a la columna', 'Mittlerer Rücken, neben der Wirbelsäule', 'Milieu du dos, à côté de la colonne', 'Meio das costas, junto à coluna'], operativa('SCHIENA_ALTA'));
z('TP.DORSALE_MEDIA', 'TP', 'tronco', 'tronco', ['Regione dorsale media (laterale)', 'Mid-thoracic region (lateral)'], null, ['Schiena a metà, di lato', 'Mid-back, to the side', 'Mitad de la espalda, lateral', 'Mittlerer Rücken, seitlich', 'Milieu du dos, sur le côté', 'Meio das costas, de lado'], operativa('SCHIENA_ALTA'));
z('TP.LOMBARE', 'TP', 'tronco', 'tronco', ['Regione lombare (paravertebrale)', 'Lumbar region (paraspinal)'], null, ['Schiena bassa, vicino alla colonna', 'Lower back, next to the spine', 'Espalda baja, junto a la columna', 'Unterer Rücken, neben der Wirbelsäule', 'Bas du dos, à côté de la colonne', 'Zona lombar, junto à coluna'], certa('SCHIENA_BASSA'));
z('TP.LOMBARE_LAT', 'TP', 'tronco', 'tronco', ['Regione lombare laterale', 'Lateral lumbar region'], null, ['Schiena bassa, di lato', 'Lower back, to the side', 'Espalda baja, lateral', 'Unterer Rücken, seitlich', 'Bas du dos, sur le côté', 'Zona lombar, de lado'], certa('SCHIENA_BASSA'));
z('TP.LOMBOSACRALE', 'TP', 'tronco', 'tronco', ['Regione lombosacrale', 'Lumbosacral region'], null, ['Fondo schiena, al centro', 'Base of the spine', 'Final de la espalda, en el centro', 'Unteres Ende der Wirbelsäule, Mitte', 'Bas de la colonne, au centre', 'Fundo das costas, ao centro'], certa('SCHIENA_BASSA'), C);
z('TP.SACROILIACA', 'TP', 'tronco', 'tronco', ['Regione sacroiliaca', 'Sacroiliac region'], null, ['Fondo schiena, di lato', 'Low back, to the side', 'Final de la espalda, lateral', 'Unteres Ende des Rückens, seitlich', 'Tout en bas du dos, sur le côté', 'Fundo das costas, de lado'], operativa('SCHIENA_BASSA'));
// BACINO E ANCA
z('BA.ANCA_ANT', 'BA', 'bacino', 'anca_bacino', ['Anca anteriore', 'Anterior hip'], null, ['Anca, davanti', 'Front of the hip', 'Cadera, delante', 'Hüfte vorne', 'Hanche, devant', 'Anca, à frente'], certa('ANCA'));
z('BA.ANCA_LAT', 'BA', 'bacino', 'anca_bacino', ['Anca laterale', 'Lateral hip'], null, ['Anca, di lato', 'Side of the hip', 'Cadera, lateral', 'Hüfte seitlich', 'Hanche, côté', 'Anca, de lado'], certa('ANCA'));
z('BA.ANCA_POST', 'BA', 'bacino', 'anca_bacino', ['Anca posteriore (regione trocanterica posteriore)', 'Posterior hip (posterior trochanteric region)'], null, ['Anca, dietro di lato', 'Back of the hip, to the side', 'Cadera, detrás y lateral', 'Hüfte hinten, seitlich', 'Hanche, derrière sur le côté', 'Anca, atrás de lado'], certa('ANCA'));
z('BA.GLUTEO_MEDIO', 'BA', 'bacino', 'anca_bacino', ['Gluteo medio', 'Gluteus medius'], null, ['Gluteo, in alto', 'Upper buttock', 'Glúteo, parte alta', 'Gesäß oben', 'Haut de la fesse', 'Glúteo, em cima'], operativa('ANCA'));
z('BA.GLUTEO_MASSIMO', 'BA', 'bacino', 'anca_bacino', ['Gluteo massimo', 'Gluteus maximus'], null, ['Gluteo', 'Buttock', 'Glúteo', 'Gesäß', 'Fesse', 'Glúteo'], operativa('ANCA'));
// COSCIA ANTERIORE
z('CA.RF.P', 'CA', 'coscia', 'coscia', ['Retto femorale', 'Rectus femoris'], 'P', ['Coscia davanti, in alto', 'Front of thigh, upper', 'Muslo delante, arriba', 'Oberschenkel vorne, oben', 'Cuisse devant, en haut', 'Coxa à frente, em cima'], certa('QUAD'));
z('CA.RF.M', 'CA', 'coscia', 'coscia', ['Retto femorale', 'Rectus femoris'], 'M', ['Coscia davanti, al centro', 'Front of thigh, middle', 'Muslo delante, en el centro', 'Oberschenkel vorne, Mitte', 'Cuisse devant, au milieu', 'Coxa à frente, ao centro'], certa('QUAD'));
z('CA.DISTALE', 'CA', 'coscia', 'coscia', ['Regione distale del quadricipite (tendine quadricipitale)', 'Distal quadriceps (quadriceps tendon)'], 'D', ['Coscia davanti, sopra il ginocchio', 'Front of thigh, above the knee', 'Muslo delante, encima de la rodilla', 'Oberschenkel vorne, über dem Knie', 'Cuisse devant, au-dessus du genou', 'Coxa à frente, acima do joelho'], certa('QUAD'));
z('CA.VL.P', 'CA', 'coscia', 'coscia', ['Vasto laterale', 'Vastus lateralis'], 'P', ['Coscia, lato esterno, in alto', 'Outer thigh, upper', 'Muslo, lado externo, arriba', 'Oberschenkel außen, oben', 'Cuisse extérieur, en haut', 'Coxa, lado de fora, em cima'], certa('QUAD'));
z('CA.VL.M', 'CA', 'coscia', 'coscia', ['Vasto laterale', 'Vastus lateralis'], 'M', ['Coscia, lato esterno, al centro', 'Outer thigh, middle', 'Muslo, lado externo, en el centro', 'Oberschenkel außen, Mitte', 'Cuisse extérieur, au milieu', 'Coxa, lado de fora, ao centro'], certa('QUAD'));
z('CA.VL.D', 'CA', 'coscia', 'coscia', ['Vasto laterale', 'Vastus lateralis'], 'D', ['Coscia, lato esterno, in basso', 'Outer thigh, lower', 'Muslo, lado externo, abajo', 'Oberschenkel außen, unten', 'Cuisse extérieur, en bas', 'Coxa, lado de fora, em baixo'], certa('QUAD'));
z('CA.VM', 'CA', 'coscia', 'coscia', ['Vasto mediale', 'Vastus medialis'], 'D', ['Coscia davanti, interno sopra il ginocchio', 'Front of thigh, inner side above the knee', 'Muslo delante, lado interno encima de la rodilla', 'Oberschenkel vorne, innen über dem Knie', 'Cuisse devant, côté intérieur au-dessus du genou', 'Coxa à frente, por dentro acima do joelho'], certa('QUAD'));
// COSCIA MEDIALE
z('CM.ADD_LUNGO', 'CM', 'coscia', 'coscia', ['Adduttore lungo (regione adduttoria prossimale)', 'Adductor longus (proximal adductor region)'], 'P', ['Interno coscia, in alto', 'Inner thigh, upper', 'Muslo interno, arriba', 'Oberschenkel innen, oben', 'Cuisse intérieur, en haut', 'Parte interna da coxa, em cima'], operativa('ANCA'));
z('CM.MEDIALE_DIST', 'CM', 'coscia', 'coscia', ['Regione mediale media e distale (adduttori distali, gracile)', 'Mid and distal medial region (distal adductors, gracilis)'], 'M', ['Interno coscia, a metà', 'Inner thigh, middle', 'Muslo interno, en el centro', 'Oberschenkel innen, Mitte', 'Cuisse intérieur, au milieu', 'Parte interna da coxa, a meio'], nessuna);
z('CM.GRANDE_ADD', 'CM', 'coscia', 'coscia', ['Grande adduttore', 'Adductor magnus'], null, ['Interno coscia, verso il dietro', 'Inner thigh, towards the back', 'Muslo interno, hacia atrás', 'Oberschenkel innen, nach hinten', 'Cuisse intérieur, vers l\'arrière', 'Parte interna da coxa, para trás'], operativa('HAMSTRING'));
// COSCIA POSTERIORE
for (const [m, anat, pos] of [['BF', ['Bicipite femorale', 'Biceps femoris'], ['esterno', 'outer', 'externo', 'außen', 'extérieur', 'por fora']], ['ST', ['Semitendinoso', 'Semitendinosus'], ['al centro', 'centre', 'centro', 'Mitte', 'centre', 'ao centro']], ['SM', ['Semimembranoso', 'Semimembranosus'], ['interno', 'inner', 'interno', 'innen', 'intérieur', 'por dentro']]]) {
  for (const [lv, alt] of [['P', ['in alto', 'upper', 'arriba', 'oben', 'en haut', 'em cima']], ['M', ['a metà', 'middle', 'a media altura', 'auf halber Höhe', 'au milieu', 'a meio']], ['D', ['in basso', 'lower', 'abajo', 'unten', 'en bas', 'em baixo']]]) {
    z(`CP.${m}.${lv}`, 'CP', 'coscia', 'coscia', anat, lv, [`Coscia dietro, ${pos[0]}, ${alt[0]}`, `Back of thigh, ${pos[1]}, ${alt[1]}`, `Muslo detrás, ${pos[2]}, ${alt[2]}`, `Oberschenkel hinten, ${pos[3]}, ${alt[3]}`, `Cuisse arrière, ${pos[4]}, ${alt[4]}`, `Coxa atrás, ${pos[5]}, ${alt[5]}`], certa('HAMSTRING'));
  }
}
// GINOCCHIO
z('GI.ROTULA', 'GI', 'ginocchio', 'ginocchio', ['Rotula', 'Patella'], null, ['Rotula', 'Kneecap', 'Rótula', 'Kniescheibe', 'Rotule', 'Rótula'], certa('GINOCCHIO'));
z('GI.TENDINE_ROT', 'GI', 'ginocchio', 'ginocchio', ['Tendine rotuleo', 'Patellar tendon'], null, ['Subito sotto la rotula', 'Just below the kneecap', 'Justo debajo de la rótula', 'Direkt unter der Kniescheibe', 'Juste sous la rotule', 'Logo abaixo da rótula'], certa('GINOCCHIO'));
z('GI.INFRAROT', 'GI', 'ginocchio', 'ginocchio', ['Regione infrarotulea (tuberosità tibiale)', 'Infrapatellar region (tibial tuberosity)'], null, ['Sotto la rotula, sull\'osso', 'Below the kneecap, on the bone', 'Debajo de la rótula, sobre el hueso', 'Unter der Kniescheibe, auf dem Knochen', 'Sous la rotule, sur l\'os', 'Abaixo da rótula, no osso'], certa('GINOCCHIO'));
z('GI.MEDIALE', 'GI', 'ginocchio', 'ginocchio', ['Ginocchio, regione mediale', 'Knee, medial region'], null, ['Ginocchio, lato interno', 'Knee, inner side', 'Rodilla, lado interno', 'Knie innen', 'Genou, côté intérieur', 'Joelho, lado de dentro'], certa('GINOCCHIO'));
z('GI.LATERALE', 'GI', 'ginocchio', 'ginocchio', ['Ginocchio, regione laterale', 'Knee, lateral region'], null, ['Ginocchio, lato esterno', 'Knee, outer side', 'Rodilla, lado externo', 'Knie außen', 'Genou, côté extérieur', 'Joelho, lado de fora'], certa('GINOCCHIO'));
z('GI.POST_MED', 'GI', 'ginocchio', 'ginocchio', ['Ginocchio, regione posteromediale', 'Knee, posteromedial region'], null, ['Dietro il ginocchio, interno', 'Back of the knee, inner', 'Detrás de la rodilla, interno', 'Kniekehle innen', 'Arrière du genou, intérieur', 'Atrás do joelho, por dentro'], certa('GINOCCHIO'));
z('GI.POPLITEO', 'GI', 'ginocchio', 'ginocchio', ['Cavo popliteo', 'Popliteal fossa'], null, ['Dietro il ginocchio, al centro', 'Back of the knee, centre', 'Detrás de la rodilla, en el centro', 'Kniekehle Mitte', 'Arrière du genou, au centre', 'Atrás do joelho, ao centro'], certa('GINOCCHIO'));
z('GI.POST_LAT', 'GI', 'ginocchio', 'ginocchio', ['Ginocchio, regione posterolaterale', 'Knee, posterolateral region'], null, ['Dietro il ginocchio, esterno', 'Back of the knee, outer', 'Detrás de la rodilla, externo', 'Kniekehle außen', 'Arrière du genou, extérieur', 'Atrás do joelho, por fora'], certa('GINOCCHIO'));
// GAMBA ANTERIORE E LATERALE
z('GN.TIBIALE', 'GN', 'gamba', 'gamba', ['Regione tibiale (margine mediale della tibia)', 'Tibial region (medial tibial border)'], null, ['Stinco, sull\'osso', 'Shin, on the bone', 'Espinilla, sobre el hueso', 'Schienbein, auf dem Knochen', 'Tibia, sur l\'os', 'Canela, no osso'], nessuna);
z('GN.TIB_ANT', 'GN', 'gamba', 'gamba', ['Tibiale anteriore (regione anterolaterale)', 'Tibialis anterior (anterolateral region)'], null, ['Stinco, muscolo davanti', 'Shin, front muscle', 'Espinilla, músculo delantero', 'Schienbein, vorderer Muskel', 'Tibia, muscle avant', 'Canela, músculo da frente'], nessuna);
z('GN.ESTENSORI', 'GN', 'gamba', 'gamba', ['Estensori delle dita (regione anterolaterale distale)', 'Toe extensors (distal anterolateral region)'], null, ['Stinco, in basso davanti', 'Lower shin, front', 'Espinilla, abajo delante', 'Unteres Schienbein vorne', 'Bas du tibia, devant', 'Canela, em baixo à frente'], nessuna);
z('GN.PERONEALE', 'GN', 'gamba', 'gamba', ['Regione peroneale / fibulare', 'Peroneal / fibular region'], null, ['Gamba, lato esterno', 'Outer lower leg', 'Pierna, lado externo', 'Unterschenkel außen', 'Jambe, côté extérieur', 'Perna, lado de fora'], nessuna);
// GAMBA POSTERIORE
z('GP.GASTRO_MED', 'GP', 'gamba', 'gamba', ['Gastrocnemio mediale', 'Medial gastrocnemius'], null, ['Polpaccio, interno, in alto', 'Calf, inner, upper', 'Gemelo, interno, arriba', 'Wade innen, oben', 'Mollet, intérieur, en haut', 'Gémeo, por dentro, em cima'], certa('POLPACCIO'));
z('GP.GASTRO_LAT', 'GP', 'gamba', 'gamba', ['Gastrocnemio laterale', 'Lateral gastrocnemius'], null, ['Polpaccio, esterno, in alto', 'Calf, outer, upper', 'Gemelo, externo, arriba', 'Wade außen, oben', 'Mollet, extérieur, en haut', 'Gémeo, por fora, em cima'], certa('POLPACCIO'));
z('GP.SOLEO', 'GP', 'gamba', 'gamba', ['Soleo', 'Soleus'], null, ['Polpaccio, ai lati, a metà', 'Calf, sides, middle', 'Gemelo, a los lados, en el centro', 'Wade seitlich, Mitte', 'Mollet, sur les côtés, au milieu', 'Gémeo, dos lados, a meio'], certa('POLPACCIO'));
z('GP.CENTRALE', 'GP', 'gamba', 'gamba', ['Regione centrale del polpaccio (giunzione miotendinea)', 'Central calf (musculotendinous junction)'], null, ['Polpaccio, al centro', 'Calf, centre', 'Gemelo, en el centro', 'Wade Mitte', 'Mollet, au centre', 'Gémeo, ao centro'], certa('POLPACCIO'));
z('GP.DISTALE', 'GP', 'gamba', 'gamba', ['Regione distale del polpaccio', 'Distal calf'], null, ['Polpaccio, in basso', 'Lower calf', 'Gemelo, abajo', 'Untere Wade', 'Bas du mollet', 'Gémeo, em baixo'], certa('POLPACCIO'));
// CAVIGLIA (Achille → Caviglia: corrispondenza indicata nel brief del 08/12/2026)
z('CV.ANTERIORE', 'CV', 'piede', 'caviglia_piede', ['Caviglia anteriore', 'Anterior ankle'], null, ['Caviglia, davanti', 'Front of the ankle', 'Tobillo, delante', 'Sprunggelenk vorne', 'Cheville, devant', 'Tornozelo, à frente'], certa('CAVIGLIA'));
z('CV.MEDIALE', 'CV', 'piede', 'caviglia_piede', ['Caviglia mediale (regione malleolare mediale)', 'Medial ankle (medial malleolar region)'], null, ['Caviglia, lato interno', 'Ankle, inner side', 'Tobillo, lado interno', 'Sprunggelenk innen', 'Cheville, côté intérieur', 'Tornozelo, lado de dentro'], certa('CAVIGLIA'));
z('CV.LATERALE', 'CV', 'piede', 'caviglia_piede', ['Caviglia laterale (regione malleolare laterale)', 'Lateral ankle (lateral malleolar region)'], null, ['Caviglia, lato esterno', 'Ankle, outer side', 'Tobillo, lado externo', 'Sprunggelenk außen', 'Cheville, côté extérieur', 'Tornozelo, lado de fora'], certa('CAVIGLIA'));
z('CV.POST_MED', 'CV', 'piede', 'caviglia_piede', ['Caviglia, regione posteriore mediale (retromalleolare)', 'Ankle, posteromedial (retromalleolar)'], null, ['Caviglia dietro, interno', 'Back of the ankle, inner', 'Tobillo detrás, interno', 'Sprunggelenk hinten, innen', 'Cheville derrière, intérieur', 'Tornozelo atrás, por dentro'], certa('CAVIGLIA'));
z('CV.POST_LAT', 'CV', 'piede', 'caviglia_piede', ['Caviglia, regione posteriore laterale (retromalleolare)', 'Ankle, posterolateral (retromalleolar)'], null, ['Caviglia dietro, esterno', 'Back of the ankle, outer', 'Tobillo detrás, externo', 'Sprunggelenk hinten, außen', 'Cheville derrière, extérieur', 'Tornozelo atrás, por fora'], certa('CAVIGLIA'));
z('CV.ACHILLE', 'CV', 'piede', 'caviglia_piede', ['Tendine d\'Achille', 'Achilles tendon'], null, ['Tendine sopra il tallone', 'Tendon above the heel', 'Tendón encima del talón', 'Sehne über der Ferse', 'Tendon au-dessus du talon', 'Tendão acima do calcanhar'], certa('CAVIGLIA'));
// PIEDE
z('PD.DORSO', 'PD', 'piede', 'caviglia_piede', ['Dorso del piede', 'Dorsum of the foot'], null, ['Collo del piede', 'Top of the foot', 'Empeine', 'Fußrücken', 'Dessus du pied', 'Peito do pé'], certa('PIEDE'));
z('PD.MEDIALE', 'PD', 'piede', 'caviglia_piede', ['Piede, regione mediale', 'Foot, medial region'], null, ['Piede, lato interno', 'Foot, inner side', 'Pie, lado interno', 'Fuß innen', 'Pied, côté intérieur', 'Pé, lado de dentro'], certa('PIEDE'));
z('PD.LATERALE', 'PD', 'piede', 'caviglia_piede', ['Piede, regione laterale', 'Foot, lateral region'], null, ['Piede, lato esterno', 'Foot, outer side', 'Pie, lado externo', 'Fuß außen', 'Pied, côté extérieur', 'Pé, lado de fora'], certa('PIEDE'));
z('PD.METATARSALE', 'PD', 'piede', 'caviglia_piede', ['Regione metatarsale (avampiede)', 'Metatarsal region (forefoot)'], null, ['Avampiede', 'Forefoot', 'Antepié', 'Vorfuß', 'Avant du pied', 'Antepé'], certa('PIEDE'));
z('PD.ALLUCE', 'PD', 'piede', 'caviglia_piede', ['Alluce', 'Big toe'], null, ['Alluce', 'Big toe', 'Dedo gordo del pie', 'Großzehe', 'Gros orteil', 'Dedo grande do pé'], certa('PIEDE'));
z('PD.DITA', 'PD', 'piede', 'caviglia_piede', ['Dita del piede', 'Toes'], null, ['Dita del piede', 'Toes', 'Dedos del pie', 'Zehen', 'Orteils', 'Dedos do pé'], certa('PIEDE'));
z('PD.TALLONE', 'PD', 'piede', 'caviglia_piede', ['Tallone (regione calcaneare)', 'Heel (calcaneal region)'], null, ['Tallone', 'Heel', 'Talón', 'Ferse', 'Talon', 'Calcanhar'], certa('PIEDE'));
z('PD.PIANTA', 'PD', 'piede', 'caviglia_piede', ['Pianta del piede', 'Sole of the foot'], null, ['Pianta del piede', 'Sole of the foot', 'Planta del pie', 'Fußsohle', 'Plante du pied', 'Planta do pé'], certa('PIEDE'));

export const ZONE = Z;
export const zona = (codice) => Z.find(x => x.codice === codice);

// --- GEOMETRIA ---------------------------------------------------------------------------------------
// Sagoma: contorno della metà destra dell'immagine (poi specchiato).
const SAGOMA_META = [
  [100, 10], [111, 12], [118, 20], [121, 32], [120, 44], [117, 54], [112, 62], [110, 70], [111, 79],
  [120, 84], [134, 88], [147, 91], [156, 97], [161, 108], [163, 122], [165, 140], [166, 160], [168, 178],
  [172, 196], [175, 216], [176, 236], [180, 250], [182, 266], [179, 282], [173, 292], [166, 288], [163, 272],
  [161, 256], [160, 240], [156, 220], [151, 198], [149, 180], [146, 160], [144, 140], [142, 122],
  [139, 128], [137, 145], [133, 165], [131, 182], [134, 200], [138, 218], [140, 236], [140, 256], [138, 280],
  [135, 305], [132, 330], [130, 345], [130, 360], [132, 378], [131, 398], [127, 420], [124, 440], [125, 452],
  [128, 462], [127, 470], [118, 472], [112, 470], [111, 460], [112, 448], [112, 430], [110, 410], [109, 388],
  [110, 368], [110, 350], [108, 330], [106, 305], [104, 280], [102, 256], [100, 244],
];
// contorni (x in funzione di y) ricavati dagli stessi punti
const lin = (punti) => { const p = punti.slice().sort((a, b) => a[1] - b[1]); return (y) => {
  if (y <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) if (y <= p[i][1]) { const [x0, y0] = p[i - 1], [x1, y1] = p[i]; return x0 + (x1 - x0) * (y - y0) / (y1 - y0); }
  return p[p.length - 1][0];
}; };
const GAMBA_IN = lin([[100, 244], [102, 256], [104, 280], [106, 305], [108, 330], [110, 350], [110, 368], [109, 388], [110, 410], [112, 430], [112, 448], [111, 460], [112, 470]]);
const GAMBA_OUT = lin([[140, 236], [140, 256], [138, 280], [135, 305], [132, 330], [130, 345], [130, 360], [132, 378], [131, 398], [127, 420], [124, 440], [125, 452], [128, 462], [127, 470]]);
const BRACCIO_IN = lin([[142, 122], [144, 140], [146, 160], [149, 180], [151, 198], [156, 220], [160, 240], [161, 256], [163, 272], [166, 288]]);
const BRACCIO_OUT = lin([[163, 122], [165, 140], [166, 160], [168, 178], [172, 196], [175, 216], [176, 236], [180, 250], [182, 266], [179, 282], [173, 292]]);
const P = lin([[138, 100], [141, 124], [146, 200], [150, 300], [150, 480]]); // separa tronco/gambe dal braccio
const X = (v) => () => v;
const G = (u) => (y) => GAMBA_IN(y) + u * (GAMBA_OUT(y) - GAMBA_IN(y));
const B = (u) => (y) => BRACCIO_IN(y) + u * (BRACCIO_OUT(y) - BRACCIO_IN(y));

// Righe: [y0, y1, [confini…], [codici…]]. I codici si ripetono quando una zona occupa più celle.
const RIGHE = {
  anteriore: [
    [0, 30, [X(100), X(140)], ['TC.FRONTALE']],
    [30, 50, [X(100), X(111), X(140)], ['TC.VOLTO', 'TC.TEMPORALE']],
    [50, 62, [X(100), X(140)], ['TC.MANDIBOLA']],
    [62, 86, [X(100), X(104), X(118), X(138), X(200)], ['TC.COLLO_ANT', 'TC.CERV_LAT', 'SP.CLAVICOLARE', 'SP.ACROMIALE']],
    [86, 100, [X(100), X(138), X(200)], ['SP.CLAVICOLARE', 'SP.ACROMIALE']],
    // tronco
    [100, 132, [X(100), X(107), P], ['TA.STERNALE', 'TA.PETTORALE']],
    [132, 170, [X(100), X(118), P], ['TA.ADD_SUP', 'TA.COSTALE']],
    [170, 210, [X(100), X(118), P], ['TA.ADD_INF', 'TA.ADD_LAT']],
    [210, 250, [X(100), X(117), X(126), P], ['TA.INGUINALE', 'BA.ANCA_ANT', 'BA.ANCA_LAT']],
    // braccio (corridoio esterno alla linea P)
    [100, 126, [P, X(150), X(200)], ['SP.ANTERIORE', 'SP.LATERALE']],
    [126, 185, [P, X(200)], ['BR.ANTERIORE']],
    [185, 203, [P, X(200)], ['GA.GOMITO_ANT']],
    [203, 246, [P, X(200)], ['GA.AVAMBR_ANT']],
    [246, 258, [P, X(200)], ['PM.POLSO']],
    [258, 276, [P, B(0.55), X(200)], ['PM.PALMO', 'PM.POLLICE']],
    [276, 300, [P, X(200)], ['PM.DITA']],
    // coscia: mediale | centrale | laterale (frazioni tra contorno interno ed esterno)
    [250, 283, [X(100), G(0.32), G(0.66), P], ['CM.ADD_LUNGO', 'CA.RF.P', 'CA.VL.P']],
    [283, 312, [X(100), G(0.32), G(0.66), P], ['CM.MEDIALE_DIST', 'CA.RF.M', 'CA.VL.M']],
    [312, 338, [X(100), G(0.32), G(0.66), P], ['CA.VM', 'CA.DISTALE', 'CA.VL.D']],
    // ginocchio
    [338, 358, [X(100), G(0.3), G(0.7), P], ['GI.MEDIALE', 'GI.ROTULA', 'GI.LATERALE']],
    [358, 369, [X(100), G(0.3), G(0.7), P], ['GI.MEDIALE', 'GI.TENDINE_ROT', 'GI.LATERALE']],
    [369, 380, [X(100), G(0.3), G(0.7), P], ['GI.MEDIALE', 'GI.INFRAROT', 'GI.LATERALE']],
    // gamba
    [380, 410, [X(100), G(0.3), G(0.68), P], ['GN.TIBIALE', 'GN.TIB_ANT', 'GN.PERONEALE']],
    [410, 440, [X(100), G(0.3), G(0.68), P], ['GN.TIBIALE', 'GN.ESTENSORI', 'GN.PERONEALE']],
    // caviglia e piede
    [440, 456, [X(100), G(0.3), G(0.7), P], ['CV.MEDIALE', 'CV.ANTERIORE', 'CV.LATERALE']],
    [456, 466, [X(100), G(0.33), G(0.67), P], ['PD.MEDIALE', 'PD.DORSO', 'PD.LATERALE']],
    [466, 482, [X(100), G(0.33), G(0.67), P], ['PD.ALLUCE', 'PD.METATARSALE', 'PD.DITA']],
  ],
  posteriore: [
    [0, 34, [X(100), X(140)], ['TC.VERTICE']],
    [34, 62, [X(100), X(140)], ['TC.OCCIPITALE']],
    [62, 86, [X(100), X(118), X(138), X(200)], ['TC.COLLO_POST', 'TP.TRAPEZIO_SUP', 'SP.POSTERIORE']],
    [86, 100, [X(100), X(138), X(200)], ['TP.TRAPEZIO_SUP', 'SP.POSTERIORE']],
    // tronco
    [100, 140, [X(100), X(114), P], ['TP.INTERSCAPOLARE', 'SP.SCAPOLARE']],
    [140, 175, [X(100), X(114), P], ['TP.PARAV_DORSALE', 'TP.DORSALE_MEDIA']],
    [175, 205, [X(100), X(114), P], ['TP.LOMBARE', 'TP.LOMBARE_LAT']],
    [205, 225, [X(100), X(107), X(122), P], ['TP.LOMBOSACRALE', 'TP.SACROILIACA', 'BA.GLUTEO_MEDIO']],
    [225, 262, [X(100), X(126), P], ['BA.GLUTEO_MASSIMO', 'BA.ANCA_POST']],
    // braccio
    [100, 126, [P, X(200)], ['SP.POSTERIORE']],
    [126, 185, [P, X(200)], ['BR.POSTERIORE']],
    [185, 203, [P, X(200)], ['GA.GOMITO_POST']],
    [203, 246, [P, X(200)], ['GA.AVAMBR_POST']],
    [246, 258, [P, X(200)], ['PM.POLSO']],
    [258, 276, [P, X(200)], ['PM.DORSO']],
    [276, 300, [P, X(200)], ['PM.DITA']],
    // coscia posteriore: grande adduttore | semimembranoso | semitendinoso | bicipite femorale
    [262, 288, [X(100), G(0.22), G(0.45), G(0.7), P], ['CM.GRANDE_ADD', 'CP.SM.P', 'CP.ST.P', 'CP.BF.P']],
    [288, 314, [X(100), G(0.22), G(0.45), G(0.7), P], ['CM.GRANDE_ADD', 'CP.SM.M', 'CP.ST.M', 'CP.BF.M']],
    [314, 336, [X(100), G(0.45), G(0.7), P], ['CP.SM.D', 'CP.ST.D', 'CP.BF.D']],
    // ginocchio
    [336, 368, [X(100), G(0.3), G(0.7), P], ['GI.POST_MED', 'GI.POPLITEO', 'GI.POST_LAT']],
    // gamba posteriore
    [368, 400, [X(100), G(0.5), P], ['GP.GASTRO_MED', 'GP.GASTRO_LAT']],
    [400, 420, [X(100), G(0.27), G(0.73), P], ['GP.SOLEO', 'GP.CENTRALE', 'GP.SOLEO']],
    [420, 438, [X(100), P], ['GP.DISTALE']],
    // caviglia e piede
    [438, 456, [X(100), G(0.3), G(0.7), P], ['CV.POST_MED', 'CV.ACHILLE', 'CV.POST_LAT']],
    [456, 466, [X(100), P], ['PD.TALLONE']],
    [466, 482, [X(100), P], ['PD.PIANTA']],
  ],
};

// --- Costruzione delle forme ---
const f1 = (v) => Math.round(v * 10) / 10;
const specchiaPt = (p) => [f1(200 - p[0]), p[1]];
function cella(y0, y1, sx, dx) {
  const ys = []; for (let y = y0; y < y1; y += 2) ys.push(y); ys.push(y1);
  return [...ys.map(y => [f1(sx(y)), y]), ...ys.slice().reverse().map(y => [f1(dx(y)), y])];
}
const poligono = (pt) => 'M' + pt.map(p => p.join(' ')).join(' L') + 'Z';

function sagomaCompleta() { return [...SAGOMA_META, ...SAGOMA_META.slice(1, -1).reverse().map(([x, y]) => [200 - x, y])]; }
function curvaChiusa(pt) {        // curva morbida chiusa che passa per tutti i punti (Catmull-Rom → Bézier)
  const n = pt.length;
  let d = `M${f1(pt[0][0])} ${f1(pt[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pt[(i - 1 + n) % n], p1 = pt[i], p2 = pt[(i + 1) % n], p3 = pt[(i + 2) % n];
    d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + 'Z';
}
export const SAGOMA_PATH = curvaChiusa(sagomaCompleta());

// FORME: una per zona, vista e lato. id = «vista:codice:lato»; chiave = «codice.lato» (= codice anatomico completo).
function costruisci() {
  const out = [];
  for (const vista of ['anteriore', 'posteriore']) {
    const latoDestra = vista === 'anteriore' ? 'SX' : 'DX', latoSinistra = latoDestra === 'SX' ? 'DX' : 'SX';
    const celle = {};
    for (const [y0, y1, confini, codici] of RIGHE[vista]) {
      codici.forEach((c, i) => { (celle[c] ||= []).push(cella(y0, y1, confini[i], confini[i + 1])); });
    }
    for (const [codice, lista] of Object.entries(celle)) {
      const zz = zona(codice);
      if (!zz) throw new Error('Zona senza dizionario: ' + codice);
      if (zz.centrale) {
        out.push({ id: `${vista}:${codice}:C`, codice, lato: 'C', vista, path: lista.map(p => poligono(p) + poligono(p.map(specchiaPt))).join('') });
      } else {
        out.push({ id: `${vista}:${codice}:${latoDestra}`, codice, lato: latoDestra, vista, path: lista.map(poligono).join('') });
        out.push({ id: `${vista}:${codice}:${latoSinistra}`, codice, lato: latoSinistra, vista, path: lista.map(p => poligono(p.map(specchiaPt))).join('') });
      }
    }
  }
  return out.map(f => ({ ...f, chiave: `${f.codice}.${f.lato}` }));
}
export const FORME = costruisci();
// viste in cui ogni zona compare (polso e dita compaiono in tutte e due)
export const vistePer = (codice) => [...new Set(FORME.filter(f => f.codice === codice).map(f => f.vista))];

// Ingrandimento di un segmento per un lato e una vista. Il box è descritto per la metà destra dell'immagine:
// si specchia quando il lato richiesto sta a sinistra dello schermo in quella vista.
export function boxSegmento(seg, lato, vista) {
  const s = SEGMENTI[seg];
  const [x, y, w, h] = s.box;
  if (s.centrale || lato === 'C') return s.centrale ? [x, y, w, h] : [100 - w / 2, y, w, h];
  const aDestra = (vista === 'anteriore') === (lato === 'SX');
  return aDestra ? [x, y, w, h] : [200 - x - w, y, w, h];
}

// Linee anatomiche di riferimento (solo disegno). Solo punti fissi: clavicole, linea alba, ombelico,
// legamento inguinale, rotule, malleoli, scapole, colonna, piega glutea, piega poplitea.
const LINEE = {
  anteriore: { m: ['M104 90 Q122 91 141 94', 'M137 214 Q121 231 104 241', 'M114 446 Q118 449 122 446'], c: ['M100 132 L100 214', 'M97 205 Q100 208 103 205'], cerchi: [[119, 348, 6, 8]] },
  posteriore: { m: ['M111 104 Q128 99 137 108 Q133 129 121 140 Q112 127 111 104', 'M102 262 Q121 270 141 258', 'M108 351 Q121 356 134 351'], c: ['M100 92 L100 214', 'M100 222 L100 256'], cerchi: [[110, 212, 1.6, 1.6]] },
};
export function lineeVista(vista) {
  const l = LINEE[vista];
  const specchia = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => `${200 - Number(x)} ${y}`);
  return { paths: [...l.m, ...l.m.map(specchia), ...l.c], cerchi: [...l.cerchi, ...l.cerchi.map(([x, y, rx, ry]) => [200 - x, y, rx, ry])] };
}

// --- CORRISPONDENZA STORICA E DESCRIZIONE DI UNA SCELTA -------------------------------------------------
export const STATI_CORRISPONDENZA = {
  certa: L('certa', 'confirmed'),
  operativa: L('operativa (mappatura approvata il 08/12/2026)', 'operational (mapping approved on 08/12/2026)'),
  da_confermare: L('da confermare', 'to be confirmed'),
  da_decidere: L('da decidere (più ipotesi)', 'to be decided (several options)'),
  nessuna: L('nessuna categoria storica', 'no historical category'),
};
// Stati che scrivono la categoria storica equivalente: certa e operativa (approvata). Gli altri lasciano il campo vuoto.
export const scriveStorico = (stato) => stato === 'certa' || stato === 'operativa';
export function corrispondenza(codice, lato) {
  const zz = zona(codice), [stato, d] = zz.corr;
  const latoStorico = zz.centrale ? 'C' : lato;
  return {
    stato,
    distretto: scriveStorico(stato) ? d : null,
    valore_storico: scriveStorico(stato) ? valoreStorico(d, latoStorico) : null,      // scritto SOLO se certa o operativa
    proposta: stato === 'da_confermare' ? valoreStorico(d, latoStorico) : stato === 'da_decidere' ? d.map(x => distretto(x).nome.it).join(' / ') : null,
  };
}
// nome anatomico completo (per lo staff) e nome semplice (per l'atleta)
export const nomeAnatomico = (zz, lingua = 'it') => zz.anat[lingua] + (zz.livello ? `, ${LIVELLI[zz.livello][lingua]}` : '');

// Riga di zona pronta da salvare (stessa forma per mappa ed elenco).
export function sceltaZona(codice, lato, fonte, vista = null) {
  const zz = zona(codice);
  const l = zz.centrale ? 'C' : lato;
  const corr = corrispondenza(codice, l);
  return {
    codice, lato: l, codice_completo: `${codice}.${l}`, vista: vista || vistePer(codice)[0], fonte_selezione: fonte,
    regione: zz.regione, sottoregione: zz.anat.it, livello: zz.livello,
    corrispondenza: corr.stato, distretto_storico: corr.distretto, valore_storico: corr.valore_storico, proposta_storica: corr.proposta,
    versione_bodymap: VERSIONE_BODYMAP,
  };
}

// Tabella completa (documentazione, pagina staff, prove): una riga per zona e lato.
export function tabellaCorrispondenza() {
  return ZONE.flatMap(zz => (zz.centrale ? ['C'] : ['DX', 'SX']).map(lato => {
    const c = corrispondenza(zz.codice, lato);
    return { codice: `${zz.codice}.${lato}`, regione: REGIONI[zz.regione].it, sottoregione: nomeAnatomico(zz), atleta: zz.atleta.it, viste: vistePer(zz.codice).join(' + '),
      lato, stato_k: c.stato, stato: STATI_CORRISPONDENZA[c.stato].it, valore_storico: c.valore_storico || '', proposta: c.proposta || '' };
  }));
}

// --- NOMI DEL BRIEF → ZONE (alcuni nomi sono sinonimi o raggruppamenti di più zone; nessuno resta scoperto).
export const NOMI_BRIEF = {
  'Testa': ['TC.VERTICE'], 'Regione frontale': ['TC.FRONTALE'], 'Regione temporale': ['TC.TEMPORALE'], 'Regione occipitale': ['TC.OCCIPITALE'],
  'Mandibola': ['TC.MANDIBOLA'], 'Volto': ['TC.VOLTO'], 'Collo anteriore': ['TC.COLLO_ANT'], 'Collo posteriore': ['TC.COLLO_POST'], 'Regione cervicale laterale': ['TC.CERV_LAT'],
  'Spalla anteriore': ['SP.ANTERIORE'], 'Spalla laterale': ['SP.LATERALE'], 'Spalla posteriore': ['SP.POSTERIORE'], 'Regione acromiale': ['SP.ACROMIALE'],
  'Regione scapolare': ['SP.SCAPOLARE'], 'Regione clavicolare': ['SP.CLAVICOLARE'],
  'Braccio anteriore': ['BR.ANTERIORE'], 'Braccio posteriore': ['BR.POSTERIORE'], 'Bicipite brachiale': ['BR.ANTERIORE'], 'Tricipite brachiale': ['BR.POSTERIORE'],
  'Regione deltoidea': ['SP.ANTERIORE', 'SP.LATERALE', 'SP.POSTERIORE'],
  'Gomito anteriore': ['GA.GOMITO_ANT'], 'Gomito posteriore': ['GA.GOMITO_POST'], 'Avambraccio anteriore': ['GA.AVAMBR_ANT'], 'Avambraccio posteriore': ['GA.AVAMBR_POST'],
  'Regione flessoria': ['GA.AVAMBR_ANT'], 'Regione estensoria': ['GA.AVAMBR_POST'],
  'Polso': ['PM.POLSO'], 'Dorso della mano': ['PM.DORSO'], 'Palmo della mano': ['PM.PALMO'], 'Pollice': ['PM.POLLICE'], 'Dita': ['PM.DITA'], 'Regione metacarpale': ['PM.PALMO', 'PM.DORSO'],
  'Regione pettorale': ['TA.PETTORALE'], 'Grande pettorale': ['TA.PETTORALE'], 'Regione sternale': ['TA.STERNALE'], 'Torace anteriore': ['TA.STERNALE', 'TA.PETTORALE'],
  'Regione costale': ['TA.COSTALE'], 'Regione addominale superiore': ['TA.ADD_SUP'], 'Regione addominale inferiore': ['TA.ADD_INF'],
  'Regione laterale addominale': ['TA.ADD_LAT'], 'Regione inguinale': ['TA.INGUINALE'],
  'Regione cervicale posteriore': ['TC.COLLO_POST'], 'Trapezio superiore': ['TP.TRAPEZIO_SUP'], 'Regione interscapolare': ['TP.INTERSCAPOLARE'],
  'Regione dorsale superiore': ['TP.INTERSCAPOLARE', 'SP.SCAPOLARE'], 'Regione dorsale media': ['TP.PARAV_DORSALE', 'TP.DORSALE_MEDIA'],
  'Regione lombare': ['TP.LOMBARE', 'TP.LOMBARE_LAT'], 'Regione lombosacrale': ['TP.LOMBOSACRALE'], 'Regione sacroiliaca': ['TP.SACROILIACA'],
  'Regione paravertebrale': ['TP.INTERSCAPOLARE', 'TP.PARAV_DORSALE', 'TP.LOMBARE'],
  'Anca anteriore': ['BA.ANCA_ANT'], 'Anca laterale': ['BA.ANCA_LAT'], 'Anca posteriore': ['BA.ANCA_POST'], 'Regione glutea': ['BA.GLUTEO_MEDIO', 'BA.GLUTEO_MASSIMO'],
  'Gluteo medio': ['BA.GLUTEO_MEDIO'], 'Gluteo massimo': ['BA.GLUTEO_MASSIMO'], 'Regione adduttoria prossimale': ['CM.ADD_LUNGO'],
  'Regione prossimale del quadricipite': ['CA.RF.P', 'CA.VL.P'], 'Retto femorale': ['CA.RF.P', 'CA.RF.M'], 'Vasto mediale': ['CA.VM'],
  'Vasto laterale': ['CA.VL.P', 'CA.VL.M', 'CA.VL.D'], 'Regione distale del quadricipite': ['CA.DISTALE', 'CA.VM', 'CA.VL.D'], 'Regione anteriore del ginocchio': ['GI.ROTULA', 'GI.TENDINE_ROT', 'GI.INFRAROT'],
  'Bicipite femorale': ['CP.BF.P', 'CP.BF.M', 'CP.BF.D'], 'Semitendinoso': ['CP.ST.P', 'CP.ST.M', 'CP.ST.D'], 'Semimembranoso': ['CP.SM.P', 'CP.SM.M', 'CP.SM.D'],
  'Regione prossimale degli ischiocrurali': ['CP.BF.P', 'CP.ST.P', 'CP.SM.P'], 'Regione distale degli ischiocrurali': ['CP.BF.D', 'CP.ST.D', 'CP.SM.D'],
  'Adduttore lungo': ['CM.ADD_LUNGO'], 'Adduttore breve': ['CM.ADD_LUNGO'], 'Grande adduttore': ['CM.GRANDE_ADD'],
  'Regione mediale prossimale': ['CM.ADD_LUNGO'], 'Regione mediale distale': ['CM.MEDIALE_DIST'],
  'Ginocchio · regione anteriore': ['GI.ROTULA', 'GI.TENDINE_ROT', 'GI.INFRAROT'], 'Rotula': ['GI.ROTULA'], 'Tendine rotuleo': ['GI.TENDINE_ROT'],
  'Ginocchio · regione mediale': ['GI.MEDIALE', 'GI.POST_MED'], 'Ginocchio · regione laterale': ['GI.LATERALE', 'GI.POST_LAT'],
  'Ginocchio · regione posteriore': ['GI.POST_MED', 'GI.POPLITEO', 'GI.POST_LAT'], 'Cavo popliteo': ['GI.POPLITEO'], 'Regione infrarotulea': ['GI.INFRAROT'],
  'Tibiale anteriore': ['GN.TIB_ANT'], 'Regione anterolaterale': ['GN.TIB_ANT', 'GN.ESTENSORI'], 'Estensori delle dita': ['GN.ESTENSORI'],
  'Regione tibiale': ['GN.TIBIALE'], 'Regione peroneale/fibulare': ['GN.PERONEALE'],
  'Gastrocnemio mediale': ['GP.GASTRO_MED'], 'Gastrocnemio laterale': ['GP.GASTRO_LAT'], 'Soleo': ['GP.SOLEO'], 'Regione centrale del polpaccio': ['GP.CENTRALE'],
  'Regione distale del polpaccio': ['GP.DISTALE'], 'Giunzione miotendinea': ['GP.CENTRALE'], "Tendine d'Achille": ['CV.ACHILLE'],
  'Caviglia anteriore': ['CV.ANTERIORE'], 'Caviglia mediale': ['CV.MEDIALE'], 'Caviglia laterale': ['CV.LATERALE'], 'Regione malleolare mediale': ['CV.MEDIALE'],
  'Regione malleolare laterale': ['CV.LATERALE'], 'Caviglia · regione posteriore': ['CV.POST_MED', 'CV.ACHILLE', 'CV.POST_LAT'], "Regione del tendine d'Achille": ['CV.ACHILLE'],
  'Dorso del piede': ['PD.DORSO'], 'Pianta del piede': ['PD.PIANTA'], 'Tallone': ['PD.TALLONE'], 'Regione calcaneare': ['PD.TALLONE'], 'Regione metatarsale': ['PD.METATARSALE'],
  'Avampiede': ['PD.METATARSALE', 'PD.ALLUCE', 'PD.DITA'], 'Alluce': ['PD.ALLUCE'], 'Dita del piede': ['PD.DITA'], 'Piede · regione mediale': ['PD.MEDIALE'], 'Piede · regione laterale': ['PD.LATERALE'],
};
// Note sui nomi che non si possono distinguere toccando la pelle (documentate in docs/BODY_MAP.md).
export const NOTE_NOMI = {
  'Adduttore breve': 'Profondo, sotto l\'adduttore lungo: dalla superficie non si distingue. Confluisce in «Adduttore lungo».',
  'Semimembranoso': 'In parte sotto il semitendinoso: la colonna più interna della coscia dietro è una localizzazione di superficie, non una certezza anatomica.',
  'Regione deltoidea': 'Il deltoide copre spalla anteriore, laterale e posteriore: è un raggruppamento delle tre zone.',
};

// --- ESEMPI TIPICI DEL CALCIO (prove automatiche e documentazione): nome → codice e categoria storica attesa.
export const ESEMPI_CALCIO = [
  ['Retto femorale (alto)', 'CA.RF.P', 'QUAD'], ['Vasto mediale', 'CA.VM', 'QUAD'], ['Vasto laterale (medio)', 'CA.VL.M', 'QUAD'],
  ['Adduttore lungo', 'CM.ADD_LUNGO', 'ANCA'], ['Bicipite femorale (medio)', 'CP.BF.M', 'HAMSTRING'], ['Semitendinoso (alto)', 'CP.ST.P', 'HAMSTRING'],
  ['Gastrocnemio mediale', 'GP.GASTRO_MED', 'POLPACCIO'], ['Soleo', 'GP.SOLEO', 'POLPACCIO'], ['Tibiale anteriore', 'GN.TIB_ANT', null],
  ['Tendine d\'Achille', 'CV.ACHILLE', 'CAVIGLIA'], ['Regione inguinale', 'TA.INGUINALE', 'ANCA'], ['Regione glutea (gluteo massimo)', 'BA.GLUTEO_MASSIMO', 'ANCA'],
  ['Regione lombare', 'TP.LOMBARE', 'SCHIENA_BASSA'], ['Caviglia mediale', 'CV.MEDIALE', 'CAVIGLIA'], ['Caviglia laterale', 'CV.LATERALE', 'CAVIGLIA'],
];
