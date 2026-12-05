const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const CSV_PATH = path.join(__dirname, 'animais.csv');
const TEMPLATE_PATH = path.join(__dirname, 'template.svg');
const OUTPUT_DIR = path.join(__dirname, 'output');

const COLORS = {
    'amarelo': '#f5cb5c',
    'verde': '#92cb92',
    'azul': '#79969f',
    'preto': '#333533',
    'branco': '#f6fbf0'
};

const ICON_COLORS = {
    'amarelo': '#f5cb5c',
    'verde': '#92cb92',
    'azul': '#79969f',
    'preto': '#e6e6e6'
};

const ANIMAL_LABEL_MAP = {
    'Mosquito-da-dengue': 'mosquito',
    'Joaninha': 'joaninha',
    'Vaga-lume': 'vagalume',
    'Abelha': 'abelha',
    'Peixe-lápis': 'peixe_lapis',
    'Perereca-de-vidro': 'perereca_de_vidro',
    'Borboleta 88': 'borboleta',
    'Lagarto': 'lagarto',
    'Rã-do-brejo-pequena': 'ra_do_brejo',
    'Bicho-pau': 'bicho_pau',
    'Beija-flor': 'beija_flor',
    'Lagartixa': 'lagartixa',
    'Rato-do-campo': 'rato_do_campo',
    'Lagarto pequeno': 'lagarto_pequeno',
    'Sapo-cururu': 'sapo_cururu',
    'Morcego beija-flor': 'morcego_beija_flor',
    'Calango-do-Cerrado': 'calango',
    'Preá': 'prea',
    'Mico-leão-dourado': 'mico_leao_dourado',
    'Tatu-galinha': 'tatu',
    'Preguiça-marmota': 'preguica',
    'Macaco-aranha': 'macaco_aranha',
    'Tartaruga-da-amazônia': 'tartaruga',
    'Tamanduá-mirim': 'tamandua',
    'Cachorra-larga': 'cachorra_grande',
    'Harpia': 'harpia',
    'Capivara': 'capivara',
    'Lobo-guará': 'lobo_guara',
    'Ema': 'ema',
    'Onça-pintada': 'onca',
    'Cervo-do-pantanal': 'cervo',
    'Pirarucu': 'Pirarucu',
    'Sucuri-verde': 'sucuri'
};

const ALL_ANIMAL_LABELS = [
    'abelha', 'mosquito', 'joaninha', 'vagalume', 'peixe_lapis', 'perereca_de_vidro',
    'borboleta', 'lagarto', 'ra_do_brejo', 'bicho_pau', 'beija_flor', 'lagarto_pequeno',
    'lagartixa', 'rato_do_campo', 'sapo_cururu', 'morcego_beija_flor', 'calango',
    'prea', 'mico_leao_dourado', 'tatu', 'preguica', 'macaco_aranha', 'tartaruga',
    'tamandua', 'cachorra_grande', 'harpia', 'capivara', 'lobo_guara', 'ema',
    'cervo', 'onca', 'boto_cor_de_rosa', 'Pirarucu', 'sucuri'
];

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR);
}

function parseCSV(content) {
    const lines = content.split('\n').filter(line => line.trim() !== '');
    const headers = lines[0].split(',');
    return lines.slice(1).map(line => {
        const values = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            if (line[i] === '"') inQuotes = !inQuotes;
            else if (line[i] === ',' && !inQuotes) {
                values.push(current);
                current = '';
            } else {
                current += line[i];
            }
        }
        values.push(current);
        
        const obj = {};
        headers.forEach((header, i) => {
            obj[header.trim()] = values[i] ? values[i].trim() : '';
        });
        return obj;
    });
}

function getRoleLabel(roleName) {
    if (!roleName) return null;
    const name = roleName.toLowerCase();
    if (name.includes('polinizador')) return 'polinizadores';
    if (name.includes('dispersor') || name.includes('dispensor')) return 'dispensores';
    if (name.includes('predador')) return 'predador';
    if (name.includes('presa')) return 'presa';
    return null;
}

function updateStyleFill(styleStr, hexColor) {
    if (!styleStr) return `fill:${hexColor}`;
    if (styleStr.includes('fill:')) {
        return styleStr.replace(/fill:#[a-fA-F0-9]+/, `fill:${hexColor}`);
    } else {
        return `fill:${hexColor};${styleStr}`;
    }
}

function updateStyleDisplay(styleStr, displayValue) {
    if (!styleStr) return `display:${displayValue}`;
    if (styleStr.includes('display:')) {
        return styleStr.replace(/display:[^;"]+/, `display:${displayValue}`);
    } else {
        return `display:${displayValue};${styleStr}`;
    }
}

function updateStyleOpacity(styleStr, opacityValue) {
    if (!styleStr) return `opacity:${opacityValue}`;
    if (styleStr.includes('opacity:')) {
        return styleStr.replace(/opacity:[^;"]+/, `opacity:${opacityValue}`);
    } else {
        return `opacity:${opacityValue};${styleStr}`;
    }
}

function modifyTagAttribute(svg, label, attributeUpdater) {
    const labelPattern = `inkscape:label="${label}"`;
    const tagRegex = new RegExp(`(<[^>]+${labelPattern}[^>]*?)(/?>)`, 'gs');
    
    return svg.replace(tagRegex, (match, tagStart, tagEnd) => {
        if (tagStart.includes('style="')) {
            return tagStart.replace(/style="([^"]*)"/s, (m, style) => {
                return `style="${attributeUpdater(style)}"`;
            }) + tagEnd;
        } else {
            return tagStart + ` style="${attributeUpdater('')}"` + tagEnd;
        }
    });
}

function modifyTagById(svg, id, attributeUpdater) {
    const idPattern = `id="${id}"`;
    const tagRegex = new RegExp(`(<[^>]+${idPattern}[^>]*?)(/?>)`, 'gs');
    
    return svg.replace(tagRegex, (match, tagStart, tagEnd) => {
        if (tagStart.includes('style="')) {
            return tagStart.replace(/style="([^"]*)"/s, (m, style) => {
                return `style="${attributeUpdater(style)}"`;
            }) + tagEnd;
        } else {
            return tagStart + ` style="${attributeUpdater('')}"` + tagEnd;
        }
    });
}

function generateCard(animal, template) {
    let svg = template;

    // 1. Update Texts Content
    const nameParts = animal.Nome.split('(');
    const commonName = nameParts[0].trim();
    const scientificName = nameParts[1] ? '(' + nameParts[1].trim() : '';

    svg = svg.replace(/(id="tspan107"[^>]*>)[^<]*/, `$1${commonName}`);
    svg = svg.replace(/(id="tspan596-2"[^>]*>)[^<]*/, `$1${scientificName}`);
    svg = svg.replace(/(id="tspan43"[^>]*>)[^<]*/, `$1${animal.Numero}`);

    // 2. Map Visibility
    const colorKey = animal.Cor.toLowerCase();
    const hexIconColor = ICON_COLORS[colorKey] || '#000000';
    const acaoStr = (animal.Acao_extra || '').toLowerCase();
    
    const currentAnimalLabel = ANIMAL_LABEL_MAP[commonName];
    const role1 = getRoleLabel(animal.Papel_1);
    const role2 = getRoleLabel(animal.papel_2);

    const isClassExtraActiveTmp = acaoStr.includes('peixe') || acaoStr.includes('mamífero') || acaoStr.includes('vaca') || acaoStr.includes('inseto') || acaoStr.includes('réptil') || acaoStr.includes('anfíbio') || acaoStr.includes('ave');
    const isRoleExtraActiveTmp = acaoStr.includes('polinizador') || acaoStr.includes('dispersor') || acaoStr.includes('dispensor') || acaoStr.includes('predador') || acaoStr.includes('presa');

    const isMinus = acaoStr.includes('remover') || acaoStr.includes('predar') || acaoStr.includes('come uma semente');
    const isPlus = !isMinus && (acaoStr.includes('plantar') || acaoStr.includes('ganhar') || acaoStr.includes('posicionar') || acaoStr.includes('comprar') || acaoStr.includes('olhar') || acaoStr.includes('pescar') || acaoStr.includes('jogar') || acaoStr.includes('adicionar'));

    const extraAction = {
        plus: isPlus,
        minus: isMinus,
        semente: acaoStr.includes('semente'),
        carta_animal: false,
        carta_observatorio: acaoStr.includes('observatório'),
        carta_efeito: acaoStr.includes('carta de efeito'),
        peixe_extra: acaoStr.includes('peixe'),
        mamifero_extra: acaoStr.includes('mamífero') || acaoStr.includes('vaca'),
        inseto_extra: acaoStr.includes('inseto'),
        reptil_extra: acaoStr.includes('réptil'),
        anfibio_extra: acaoStr.includes('anfibio') || acaoStr.includes('anfíbio'),
        ave_extra: acaoStr.includes('ave'),
        polinizadores_extra: acaoStr.includes('polinizador'),
        dispensores_extra: acaoStr.includes('dispersor') || acaoStr.includes('dispensor'),
        predador_extra: acaoStr.includes('predador'),
        presa_extra: acaoStr.includes('presa'),
    };

    const isClassExtraActive = !!(extraAction.peixe_extra || extraAction.mamifero_extra || extraAction.inseto_extra || extraAction.reptil_extra || extraAction.anfibio_extra || extraAction.ave_extra);
    const isRoleExtraActive = !!(extraAction.polinizadores_extra || extraAction.dispensores_extra || extraAction.predador_extra || extraAction.presa_extra);
    
    extraAction.carta_animal = acaoStr.includes('comprar uma carta') || acaoStr.includes('posicionar uma carta de animal') || (acaoStr.includes('animal') && acaoStr.includes('posicionar') && !isClassExtraActive && !isRoleExtraActive);

    const isCardExtraActive = !!(extraAction.carta_animal || extraAction.carta_observatorio || extraAction.carta_efeito);

    let hexExtraColor = COLORS['branco'];
    if (acaoStr.includes('amarelo')) hexExtraColor = COLORS['amarelo'];
    else if (acaoStr.includes('verde')) hexExtraColor = COLORS['verde'];
    else if (acaoStr.includes('azul')) hexExtraColor = COLORS['azul'];
    else if (acaoStr.includes('preto')) hexExtraColor = COLORS['preto'];

    const layersToHandle = {
        'fundo amarelo': colorKey === 'amarelo',
        'fundo verde': colorKey === 'verde',
        'fundo azul': colorKey === 'azul',
        'fundo preto': colorKey === 'preto',
        'fundo vermelho': false,
        'frame_naipe_amarelo': colorKey === 'amarelo',
        'frame_naipe_verde': colorKey === 'verde',
        'frame_naipe_azul': colorKey === 'azul',
        'frame_naipe_cartas_preto': colorKey === 'preto',
        'papel_ecologico_1': true,
        'papel_ecologico_2': !!role2,
        'polinizadores_1': role1 === 'polinizadores',
        'dispensores_1': role1 === 'dispensores',
        'predador_1': role1 === 'predador',
        'presa_1': role1 === 'presa',
        'polinizadores_2': role2 === 'polinizadores',
        'dispensores_2': role2 === 'dispensores',
        'predador_2': role2 === 'predador',
        'presa_2': role2 === 'presa',
        'inseto': animal.Classe.toLowerCase().includes('inseto'),
        'peixe': animal.Classe.toLowerCase().includes('peixe'),
        'reptil': animal.Classe.toLowerCase().includes('réptil'),
        'anfibio': animal.Classe.toLowerCase().includes('anfíbio'),
        'aves': animal.Classe.toLowerCase().includes('ave'),
        'vaca': animal.Classe.toLowerCase().includes('mamífero'),
        'icone_semente_1': parseInt(animal.Soma_semente) >= 1,
        'icone_semente_2': parseInt(animal.Soma_semente) >= 2,
        'semente_extra': extraAction.semente,
        'adicionar_posicionar': extraAction.plus,
        'remover_predar': extraAction.minus,
        'cartas_extra': isCardExtraActive,
        'carta_acao_extra_frame': isCardExtraActive,
        'carta_animal': extraAction.carta_animal,
        'carta_observatório': extraAction.carta_observatorio,
        'carta_efeito': extraAction.carta_efeito,
        'classe_extra': isClassExtraActive,
        'classe_extra_frame': isClassExtraActive,
        'peixe_extra': extraAction.peixe_extra,
        'mamifero_extra': extraAction.mamifero_extra,
        'inseto_extra': extraAction.inseto_extra,
        'reptil_extra': extraAction.reptil_extra,
        'anfibio_extra': extraAction.anfibio_extra,
        'ave_extra': extraAction.ave_extra,
        'papel_ecologico_extra': isRoleExtraActive,
        'papel-frame_extra': isRoleExtraActive,
        'polinizadores_extra': extraAction.polinizadores_extra,
        'dispensores_extra': extraAction.dispensores_extra,
        'predador_extra': extraAction.predador_extra,
        'presa_extra': extraAction.presa_extra,
        'sombra': true
    };

    ALL_ANIMAL_LABELS.forEach(label => {
        layersToHandle[label] = (label === currentAnimalLabel);
    });

    for (const [label, visible] of Object.entries(layersToHandle)) {
        const display = visible ? 'inline' : 'none';
        svg = modifyTagAttribute(svg, label, (style) => updateStyleDisplay(style, display));
    }

    const primaryColorLabels = [
        'classe-frame', 'presa_1', 'presa_2', 'predador_1', 'predador_2',
        'polinizadores_1', 'polinizadores_2', 'dispensores_1', 'dispensores_2'
    ];
    primaryColorLabels.forEach(label => {
        svg = modifyTagAttribute(svg, label, (style) => updateStyleFill(style, hexIconColor));
    });

    if (isClassExtraActive) {
        svg = modifyTagAttribute(svg, 'classe_extra_frame', (style) => updateStyleFill(style, hexExtraColor));
    }

    const roleIconsToColor = ['polinizadores_extra', 'dispensores_extra', 'predador_extra', 'presa_extra'];
    roleIconsToColor.forEach(label => {
        if (extraAction[label]) {
            let finalIconColor = hexExtraColor;
            if (hexExtraColor === COLORS['preto']) {
                finalIconColor = '#6f6f6f';
            }
            svg = modifyTagAttribute(svg, label, (style) => updateStyleFill(style, finalIconColor));
        }
    });

    const cardIconsToKeepOriginal = ['carta_animal', 'carta_efeito', 'carta_observatório'];
    cardIconsToKeepOriginal.forEach(label => {
        svg = modifyTagAttribute(svg, label, (style) => updateStyleFill(style, '#333533'));
    });

    // BLACK CARDS SPECIAL RULES
    if (colorKey === 'preto') {
        const opLabels = ['adicionar_posicionar', 'remover_predar'];
        opLabels.forEach(label => {
            svg = modifyTagAttribute(svg, label, (style) => updateStyleFill(style, '#cfcfcf'));
        });

        svg = modifyTagAttribute(svg, 'papel-frame_extra', (style) => updateStyleFill(style, '#000000'));
        
        const textIds = ['tspan107', 'tspan596-2'];
        textIds.forEach(id => {
            svg = modifyTagById(svg, id, (style) => updateStyleFill(style, '#cfcfcf'));
        });
        svg = modifyTagById(svg, 'text52-3', (style) => updateStyleFill(style, '#cfcfcf'));

        svg = modifyTagAttribute(svg, 'sombra', (style) => updateStyleOpacity(style, '0.35'));
    }

    return svg;
}

const csvData = fs.readFileSync(CSV_PATH, 'utf8');
const templateSvg = fs.readFileSync(TEMPLATE_PATH, 'utf8');
const animals = parseCSV(csvData);

animals.forEach(animal => {
    if (!animal.Nome || !animal.Numero) return;
    const fileName = `${animal.Numero.padStart(3, '0')}_${animal.Nome.replace(/[/\\?%*:|"<>]/g, '_')}.svg`;
    const outputPath = path.join(OUTPUT_DIR, fileName);
    
    console.log(`Gerando carta: ${animal.Numero} - ${animal.Nome}`);
    const cardSvg = generateCard(animal, templateSvg);
    fs.writeFileSync(outputPath, cardSvg);

    // Final Step: Convert all text to path using Inkscape CLI
    try {
        console.log(`  Convertendo textos em caminhos para: ${fileName}...`);
        execSync(`inkscape --export-type=svg --export-plain-svg --export-text-to-path "${outputPath}" -o "${outputPath}"`, { stdio: 'ignore' });
    } catch (err) {
        console.error(`  Erro ao converter textos na carta ${animal.Numero}. Certifique-se de que o Inkscape está instalado.`);
    }
});

console.log('Processo finalizado com sucesso!');
