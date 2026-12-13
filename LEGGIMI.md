# We Love Water

## Pubblicazione su Netlify

Usare Node 22 o successivo e le impostazioni di netlify.toml. Il comando node build.mjs copia soltanto le risorse pubbliche in dist. Configurare ADMIN_PASSWORD nelle variabili delle funzioni e abilitare il rilevamento dei moduli prima del deploy. Il pannello è disponibile su /admin. La demo esplicita /admin.html?demo non pubblica modifiche.

Prima di pubblicare, verificare con il titolare la bozza privacy, i fornitori, le garanzie per i trasferimenti, i tempi di conservazione, il dominio www.welovewater.it, la sede e la partita IVA. Verificare anche la conservazione separata in Netlify Forms e nel sistema di posta.

## Dashboard

La raccolta parte dopo il deploy. Nessuna importazione retroattiva. Il conteggio considera browser che hanno accettato, con un identificativo casuale mensile. Il grafico usa il calendario di Roma. Click su telefono, WhatsApp e PDF non confermano chiamate, conversazioni o download conclusi. Le visualizzazioni riguardano le pagine di prodotto.

La funzione submission-created copia le nuove richieste verificate di contatti, preventivo e assistenza nello store lovewater-cms. Gli allegati rimangono in Netlify Forms. Lo stato si aggiorna subito dal menu della richiesta. L’Excel include recapiti e messaggi, da conservare in un luogo riservato. Il file mensile contiene cinque fogli.

Il primo giorno del mese alle 04:15 UTC la funzione monthly archivia i totali del mese precedente, consultabili selezionando il mese. Nessun invio via email. I dati giornalieri vengono conservati per il mese corrente e i due precedenti, le copie delle richieste per il mese corrente e i 12 precedenti, i report aggregati per 24 mesi precedenti. Le copie più vecchie vengono eliminate con la procedura mensile. Gli stati nella lista e in Excel sono quelli correnti. Per periodi precedenti alla raccolta o fuori conservazione, valori vuoti non rappresentano statistiche storiche.

## Verifica

Eseguire npm ci, node --test tests/*.mjs e node build.mjs. I test usano un server Blobs locale isolato. Su Netlify controllare i tre moduli rilevati, il riconoscimento di submission-created e la pianificazione di monthly. Provare una richiesta di test per modulo e verificare la corrispondenza con la dashboard. Verificare anche che il rifiuto delle statistiche lasci funzionare i moduli. Le funzioni pianificate operano sul deploy pubblicato.
