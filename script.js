// Script comune a tutte le pagine delle monete.
// 1) Raggruppa ogni taglio (titolo + monete) in una scheda, e le schede in una griglia.
// 2) Gira la moneta (fronte <-> retro) con clic, Invio o barra spaziatrice.
// 3) Se manca la foto, mostra un segnaposto "Foto in arrivo" invece dell'immagine rotta.

(function () {
    var muoviPoco = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Segnaposto per le foto non ancora caricate (cerchio tratteggiato con scritta)
    var SEGNAPOSTO = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">' +
        '<circle cx="90" cy="90" r="86" fill="#1b1b1b" stroke="#6b5a2e" stroke-width="3" stroke-dasharray="8 7"/>' +
        '<text x="90" y="86" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="17" fill="#b9b9b9">Foto</text>' +
        '<text x="90" y="108" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="17" fill="#b9b9b9">in arrivo</text>' +
        '</svg>');

    // Quale faccia si vede: 'fronte' o 'retro' (all'inizio sempre il fronte)
    function lato(img) {
        return img.getAttribute('data-lato') || 'fronte';
    }

    // Rende la moneta un pulsante raggiungibile da tastiera
    function cliccabile(img) {
        img.classList.remove('senza-foto');
        img.setAttribute('role', 'button');
        img.setAttribute('tabindex', '0');
    }

    // Nessuna delle due foto c'è: segnaposto fermo, non cliccabile
    function senzaFoto(img) {
        img.classList.add('senza-foto');
        img.removeAttribute('role');
        img.removeAttribute('tabindex');
        img.removeAttribute('title');
    }

    // Manca la foto della faccia mostrata: al suo posto il segnaposto.
    // La moneta resta girabile se l'altra faccia esiste, così si può sempre tornare indietro.
    function fotoMancante(img) {
        if (img.getAttribute('src') === SEGNAPOSTO) return;
        img.setAttribute('src', SEGNAPOSTO);
        if (lato(img) === 'retro') { cliccabile(img); return; } // il fronte c'era: si torna al fronte
        var altra = new Image();
        altra.onload = function () { cliccabile(img); };
        altra.onerror = function () { senzaFoto(img); };
        altra.src = img.getAttribute('data-back');
    }

    // Gli errori di caricamento non risalgono il DOM: si ascoltano in fase di cattura
    document.addEventListener('error', function (e) {
        var img = e.target;
        if (img && img.classList && img.classList.contains('moneta') && img.hasAttribute('data-front')) fotoMancante(img);
    }, true);

    function preparaMonete() {
        function haTitolo(el) { return !!el.querySelector('h2, h3, h4, h5'); }

        // Gruppi in cui ogni moneta ha il suo titolo dentro (schema di alcune pagine fatte a mano):
        // ogni moneta diventa una scheda a sé
        var gruppi = document.querySelectorAll('.gruppo-monete');
        for (var g = 0; g < gruppi.length; g++) {
            var figli = gruppi[g].children;
            if (!figli.length) continue;
            var tutti = true;
            for (var f = 0; f < figli.length; f++) { if (!haTitolo(figli[f])) { tutti = false; break; } }
            if (!tutti) continue;
            gruppi[g].classList.add('gruppo-schede');
            for (var f2 = 0; f2 < figli.length; f2++) figli[f2].classList.add('scheda-singola');
            // Una scheda singola subito prima o dopo entra nello stesso gruppo
            var pr = gruppi[g].previousElementSibling, nx = gruppi[g].nextElementSibling;
            if (pr && pr.classList.contains('scheda-moneta')) gruppi[g].insertBefore(pr, gruppi[g].firstChild);
            if (nx && nx.classList.contains('scheda-moneta')) gruppi[g].appendChild(nx);
        }

        // Schede dei tagli: titolo (<h4 class="taglio">, oppure un <h3> usato come taglio)
        // seguito da <div class="gruppo-monete"> con monete senza titolo proprio
        var titoli = document.querySelectorAll('h4.taglio, h3');
        var griglia = null;
        for (var i = 0; i < titoli.length; i++) {
            var h4 = titoli[i];
            var gruppo = h4.nextElementSibling;
            if (!gruppo || !gruppo.classList.contains('gruppo-monete') || gruppo.classList.contains('gruppo-schede')) continue;
            if (h4.tagName === 'H3') {
                if (h4.classList.contains('separata') || h4.closest('.scheda-moneta')) continue;
                h4.classList.add('taglio');
            }

            // Una nuova griglia comincia se la scheda precedente non è subito prima
            var prima = h4.previousElementSibling;
            if (!griglia || prima !== griglia) {
                griglia = document.createElement('div');
                griglia.className = 'griglia-tagli';
                h4.parentNode.insertBefore(griglia, h4);
            }
            var scheda = document.createElement('section');
            scheda.className = 'blocco-taglio';
            var n = gruppo.children.length;
            if (n >= 2) scheda.classList.add('largo'); // sul telefono occupa tutta la riga
            griglia.appendChild(scheda);
            scheda.appendChild(h4);
            scheda.appendChild(gruppo);
        }

        // Più monete singole di seguito (<div class="scheda-moneta">) vanno affiancate in griglia
        var schede = document.querySelectorAll('.scheda-moneta');
        var gr = null;
        for (var s = 0; s < schede.length; s++) {
            var sc = schede[s];
            if (sc.parentNode.classList.contains('griglia-tagli') || sc.parentNode.classList.contains('gruppo-schede')) continue;
            var vicina = sc.nextElementSibling;
            var precedente = sc.previousElementSibling;
            var inSerie = (vicina && vicina.classList.contains('scheda-moneta')) || (gr && precedente === gr);
            if (!inSerie) continue;
            if (!gr || precedente !== gr) {
                gr = document.createElement('div');
                gr.className = 'griglia-tagli';
                sc.parentNode.insertBefore(gr, sc);
            }
            gr.appendChild(sc);
        }

        // Monete raggiungibili da tastiera e annunciate come pulsanti
        var monete = document.querySelectorAll('img.moneta[data-front][data-back]');
        for (var j = 0; j < monete.length; j++) {
            var img = monete[j];
            if (img.getAttribute('src') === SEGNAPOSTO) continue; // già gestita da fotoMancante
            if (img.complete && img.naturalWidth === 0) { fotoMancante(img); continue; }
            cliccabile(img);
        }
    }

    function gira(img) {
        if (img.classList.contains('senza-foto') || img.classList.contains('in-giro')) return;
        var versoRetro = lato(img) === 'fronte';
        var nuova = img.getAttribute(versoRetro ? 'data-back' : 'data-front');

        function cambia() {
            img.setAttribute('data-lato', versoRetro ? 'retro' : 'fronte');
            img.setAttribute('src', nuova); // se la foto manca, fotoMancante mette il segnaposto
            // Aggiorna la descrizione per chi usa un lettore di schermo
            img.alt = versoRetro
                ? img.alt.replace('(fronte)', '(retro)')
                : img.alt.replace('(retro)', '(fronte)');
        }

        if (muoviPoco) { cambia(); return; }

        // Mezza rotazione, cambio foto a metà, poi l'altra mezza
        var pronta = new Image();
        pronta.src = nuova;
        img.classList.add('in-giro');
        setTimeout(function () {
            cambia();
            img.classList.remove('in-giro');
        }, 160);
    }

    document.addEventListener('click', function (e) {
        var img = e.target.closest && e.target.closest('img.moneta[data-front][data-back]');
        if (img) gira(img);
    });

    document.addEventListener('keydown', function (e) {
        var img = e.target;
        if (!img.classList || !img.classList.contains('moneta')) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            gira(img);
        }
    });

    // Prepara in anticipo il retro quando il puntatore si avvicina, per un giro senza attese
    document.addEventListener('pointerover', function (e) {
        var img = e.target;
        if (!img.classList || !img.classList.contains('moneta') || img.dataset.precaricata) return;
        img.dataset.precaricata = '1';
        var r = new Image();
        r.src = img.getAttribute('data-back');
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', preparaMonete);
    } else {
        preparaMonete();
    }
})();
