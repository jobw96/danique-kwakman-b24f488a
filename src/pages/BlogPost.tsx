import React from 'react';
import { useParams, Link, Navigate } from '@/lib/router-compat';
import { m } from 'framer-motion';
import { Calendar, ArrowLeft, Share2 } from 'lucide-react';
import { Section } from '@/components/Section';
import { FadeIn } from '@/components/Animations';
import { BLOG_POSTS } from '@/data/blog-posts';
import { useBookingModal } from '@/components/BookingModal';
import { GlucoseKaart } from '@/components/GlucoseKaart';
import daniqueAbout from '@/assets/danique-about.webp';
import bristolStoolChart from '@/assets/bristol-stool-chart.webp';

// ISO publish dates per slug (for Article schema)
export const POST_DATES: Record<string, string> = {
  'eten-volgens-je-cyclus': '2026-12-07',
  'overgang-tips': '2026-11-20',
  'wat-is-pms': '2026-11-05',
  'pcos-pmos': '2026-10-30',
  'signalen-bloedsuiker-uit-balans': '2026-10-21',
  'darmen-gezond-houden-5-tips': '2026-06-29',
  'wat-je-ontlasting-zegt-over-je-gezondheid': '2026-07-07',
  'hormoonproof-darmvriendelijke-ontbijtjes': '2026-08-09',
  'zoete-cravings-luteale-fase': '2026-09-07',
  'zoete-cravings': '2026-09-14',
  'bloedsuikerspiegel-uitgelegd': '2026-09-30',
};

function KennismakingLink({ children }: { children: React.ReactNode }) {
  const { openModal } = useBookingModal();
  return <button type="button" onClick={openModal} className="text-primary underline font-semibold">{children}</button>;
}


// Blog content for each post
export const BLOG_CONTENT: Record<string, {
  content: React.ReactNode;
}> = {
  'eten-volgens-je-cyclus': {
    content: <>
        <p className="lead">Het ene moment heb je energie voor tien dingen tegelijk en een paar dagen later wil je alleen nog maar op de bank met chocola.</p>
        <p>Dat is geen gebrek aan discipline, maar je cyclus kan een grote rol spelen in hoe je je voelt, wat je nodig hebt en waar je trek in hebt.</p>
        <p>Kun je je eten daarop afstemmen? Dat idee heet cycle syncing en is de laatste jaren populair geworden en ik ben ook fan!</p>
        <p>In deze blog lees je wat je per fase kunt doen.</p>
        <h2>Werkt eten volgens je cyclus echt?</h2>
        <p>Eerlijk is eerlijk: er is nog beperkt onderzoek dat laat zien dat je voeding afstemmen op je cyclusfase aantoonbaar klachten vermindert.</p>
        <p>Wat we wél weten, is dat je energiebehoefte, je bloedsuikergevoeligheid en je vertering door de maand heen kunnen veranderen. Het kan dus slim zijn om je voeding per fase aan te passen. Je lichaam is namelijk niet elke week van de maand hetzelfde, dus je hebt ook niet elke week dezelfde behoefte.</p>
        <p>Zie het vooral als een manier om beter naar je lichaam te luisteren. Heb je een onregelmatige cyclus, gebruik je hormonale anticonceptie of heb je PCOS? Dan werkt de indeling in vier fases minder goed. Kijk dan vooral naar je eigen energie en klachten.</p>
        <h2>Wat eet je tijdens je menstruatie? (fase 1)</h2>
        <p>Tijdens je bloeding verlies je ijzer en voelen veel vrouwen zich moe of hebben last van krampen.</p>
        <p>Kies voor warme, makkelijk verteerbare maaltijden zoals soep, stoofgerechten, havermout of dahl. Neem ijzerrijke producten als rood vlees, ei, vis, peulvruchten, groene bladgroenten en pompoenpitten. Combineer ze met vitamine C voor een betere opname.</p>
        <p>Bloed je zwaar? Laat dan je ijzer controleren. Een laag ijzergehalte en zware bloedingen kunnen elkaar namelijk versterken.</p>
        <p>Daarnaast kan een kop gemberthee of een warme kruik bij krampen een fijne aanvulling zijn.</p>
        <p><strong>Voorbeeldgerecht:</strong> linzensoep met wortel, tomaat en spinazie, met een kneep citroen en een volkoren boterham. Linzen en spinazie leveren ijzer, tomaat en citroen vitamine C.</p>
        <h2>Wat eet je in de folliculaire fase? (fase 2)</h2>
        <p>Na je menstruatie stijgt je energie en veel vrouwen hebben zin in frisse, kleurrijke maaltijden.</p>
        <p>Zorg voor voldoende eiwitten uit eieren, vis, peulvruchten, tofu of Griekse yoghurt en eet veel groenten. Gefermenteerde producten zoals yoghurt, kefir of zuurkool passen in deze fase ook goed als je ze verdraagt.</p>
        <p><strong>Voorbeeldgerecht:</strong> een frisse quinoasalade met kikkererwten, komkommer, paprika, feta en verse kruiden, met een dressing van yoghurt en citroen.</p>
        <h2>Wat eet je rond je ovulatie? (fase 3)</h2>
        <p>Rond je eisprong voelen veel vrouwen zich energiek en kunnen ze goed intensief sporten.</p>
        <p>Eet veel vezelrijke groenten, fruit en volkoren producten en drink voldoende. Een vezelrijk eetpatroon kan je darmen helpen om hormonen die je lichaam niet meer nodig heeft af te voeren. Inspiratie vind je in mijn <Link to="/blog/hormoonproof-darmvriendelijke-ontbijtjes">hormoonproof ontbijtjes</Link>.</p>
        <p><strong>Voorbeeldgerecht:</strong> zalm uit de oven met geroosterde broccoli, venkel en wortel en volkoren couscous. Als toetje een bakje yoghurt met frambozen.</p>
        <h2>Wat eet je in de luteale fase? (fase 4)</h2>
        <p>Na de eisprong stijgt het progesteron en veel vrouwen merken meer trek, een opgeblazen buik en meer gevoeligheid voor bloedsuikerschommelingen.</p>
        <p>Je energiebehoefte kan iets hoger zijn. Probeer die extra honger dus niet weg te stoppen, maar eet regelmatig en bouw je maaltijden op uit eiwitten, vezels, gezonde vetten en langzame koolhydraten zoals havermout, zoete aardappel, rijst of peulvruchten.</p>
        <p>Magnesiumrijke producten zoals pompoenpitten, bladgroenten en pure chocolade kunnen een fijne aanvulling zijn. Beperk alcohol en cafeïne als je merkt dat je daar gevoeliger voor bent. Meer over deze fase lees je in mijn blog <Link to="/blog/wat-is-pms">Wat is PMS?</Link></p>
        <p><strong>Voorbeeldgerecht:</strong> een ovenschotel van zoete aardappel, zwarte bonen (of kipgehakt), paprika en spinazie, met pompoenpitten erover.</p>
        <h2>Hoe begin je met eten volgens je cyclus?</h2>
        <p>Begin niet met een compleet nieuw eetpatroon. Dat hou je bijna nooit vol.</p>
        <p>Kies liever per fase één of twee dingen die je lekker vindt. Houd twee tot drie maanden bij hoe je je voelt en wat je eet, zodat je je eigen patroon ontdekt. En eet vooral genoeg: een te streng of te klein eetpatroon kan je cyclus juist verstoren.</p>
        <h2>Wil je leren luisteren naar wat jouw lichaam nodig heeft?</h2>
        <p>Ik gun je een cyclus die je begrijpt en waar je mee kunt samenwerken in plaats van hormonen die je alleen maar in de weg zitten. Plan een <KennismakingLink>gratis kennismaking</KennismakingLink> in om te ontdekken hoe ik jou kan helpen.</p>
        <p>Succes,</p>
        <p>Liefs Danique</p>
        <div className="not-prose my-10 flex items-center gap-5 rounded-xl border border-border/50 p-6">
          <img src={daniqueAbout} alt="Danique Kwakman" width={80} height={80} loading="lazy" decoding="async" className="h-20 w-20 flex-shrink-0 rounded-full object-cover object-top" />
          <div>
            <p className="font-serif text-lg text-foreground">Danique Kwakman</p>
            <p className="text-sm text-muted-foreground">orthomoleculair hormoon- en darmtherapeut</p>
          </div>
        </div>
      </>
  },
  'overgang-tips': {
    content: <>
        <p className="lead">Je slaapt slechter, je cyclus verandert, je krijgt opvliegers, je slaat meer vet op rondom je buik en je hoofd voelt wazig, terwijl je leven nog net zo vol is als altijd.</p>
        <p>De overgang komt voor veel vrouwen onverwacht. Ook vrouwen in de overgangsleeftijd begeleid ik in mijn praktijk en ik zie hoe herkenbaar dit is. Je bent niet de enige en je hebt er zelf meer invloed op dan je misschien denkt, naast wat er medisch mogelijk is. In deze blog lees je tien tips die veel vrouwen helpen.</p>
        <h2>Wat gebeurt er in de overgang?</h2>
        <p>De overgang is de periode waarin je lichaam stopt met de maandelijkse cyclus. De jaren daaraan voorafgaand heten de perimenopauze en dan schommelen je hormonen sterk. Dat veroorzaakt de meeste klachten.</p>
        <p>Van menopauze spreken we wanneer je twaalf maanden niet meer hebt gemenstrueerd. Dat gebeurt gemiddeld rond je eenenvijftigste. Hoe lang en hoe heftig de overgang is, verschilt enorm per vrouw.</p>
        <h2>1: eet voldoende eiwitten</h2>
        <p>Met het ouder worden en het dalen van oestrogeen verlies je makkelijker spiermassa. Eiwitten helpen je om die te behouden, houden je langer verzadigd en ondersteunen je bloedsuiker.</p>
        <p>Verdeel ze over de dag, bijvoorbeeld met eieren, vis, peulvruchten, tofu, Griekse yoghurt of gevogelte bij elke maaltijd.</p>
        <h2>2: doe aan krachttraining</h2>
        <p>Krachttraining ondersteunt je spieren en botten. Dat wordt in de overgang extra belangrijk, omdat je botdichtheid kan afnemen.</p>
        <p>Je hoeft niet meteen met zware gewichten te beginnen. Twee keer per week oefeningen met je eigen lichaamsgewicht, elastieken of lichte gewichten is al een goed begin.</p>
        <h2>3: houd je bloedsuiker stabiel</h2>
        <p>In de overgang worden veel vrouwen gevoeliger voor schommelingen in hun bloedsuiker. Dat kan bijdragen aan energiedips, cravings en meer buikvet.</p>
        <p>Eet regelmatig, combineer koolhydraten met eiwitten en vezels en beweeg na het eten.</p>
        <h2>4: geef je slaap aandacht</h2>
        <p>Slecht slapen is een van de meest genoemde klachten, vaak door nachtelijke opvliegers of piekeren. Zorg voor een koele, donkere slaapkamer, vaste tijden en een rustige avondroutine. Probeer laat eten, alcohol en cafeïne 's avonds te vermijden.</p>
        <h2>5: leer je triggers voor opvliegers kennen</h2>
        <p>Bij veel vrouwen worden opvliegers uitgelokt door bepaalde dingen, zoals alcohol, hete dranken, pittig eten, stress of warme ruimtes.</p>
        <p>Houd een paar weken bij wanneer je een opvlieger krijgt, zodat je ziet wat bij jou een rol speelt. Kleding in laagjes en een koele slaapkamer kunnen ook verschil maken.</p>
        <h2>6: beperk alcohol en cafeïne</h2>
        <p>Alcohol en cafeïne kunnen opvliegers, nachtelijk zweten en onrustige slaap verergeren. Alcohol kan ook je bloedsuiker laten schommelen.</p>
        <p>Je hoeft niet alles te schrappen. Test wat het met jouw klachten doet!</p>
        <h2>7: ga bewust om met stress</h2>
        <p>Langdurige stress kan overgangsklachten versterken en je slaap verstoren.</p>
        <p>Plan herstelmomenten in, maak een wandeling, doe regelmatig ademhalingsoefeningen of doe gewoon even helemaal niks.</p>
        <h2>8: zorg voor je botten</h2>
        <p>Door het dalen van oestrogeen neemt je botdichtheid af. Aandacht voor calcium, vitamine D en beweging is in de overgang dus extra belangrijk.</p>
        <p>Calcium zit in sesamzaad, zuivel, chiazaad, groene bladgroenten en sardines met graat. Vitamine D maak je vooral aan door zonlicht. Het zit ook in vette vis en soms is een supplement nodig.</p>
        <h2>9: ondersteun je darmen</h2>
        <p>Sommige vrouwen krijgen in de overgang meer last van een opgeblazen buik, verstopping of een gevoelige spijsvertering. Eet vezelrijk, drink voldoende water en beweeg dagelijks. Dat is basis van een goede darmgezondheid. Heb je al langer last van je darmen? Dan kunnen we onderzoek doen naar je darmgezondheid in het <Link to="/behandelingen">1:1 darmtraject</Link>.</p>
        <h2>10: eet genoeg en kies voor voeding die je voedt</h2>
        <p>Streng diëten werkt in de overgang vaak averechts. Je lichaam komt dan nog meer onder druk te staan en je kunt spieren verliezen.</p>
        <p>Kies voor een gevarieerd eetpatroon met veel groenten, eiwitten, gezonde vetten en vezels.</p>
        <h2>Is hormoontherapie een optie in de overgang?</h2>
        <p>Hormoontherapie kan bij veel vrouwen overgangsklachten zoals opvliegers en nachtelijk zweten effectief verminderen. Er bestaan ook andere medische opties.</p>
        <p>Of het bij jou past, hangt af van je klachten, je gezondheid en je voorgeschiedenis. Dat is een keuze die je samen met je huisarts of gynaecoloog maakt.</p>
        <p>Wil je daarnaast met je voeding en leefstijl aan de slag of wil je liever niet starten met medicatie? Dan ben je van harte welkom in het <Link to="/behandelingen">1:1 hormoontraject</Link>.</p>
        <h2>Wil je ontdekken wat jouw lichaam nodig heeft?</h2>
        <p>Voel je je overvallen door de overgang en weet je niet waar je moet beginnen? Dan kijk ik graag met je mee.</p>
        <p>In mijn <Link to="/behandelingen">1:1 hormoontraject</Link> onderzoeken we samen hoe je voeding, slaap, stress, darmen en bloedsuiker samenhangen met jouw klachten. Ik help je begrijpen wat er speelt en we gaan samen aan de slag om je klachten te verminderen.</p>
        <p>Lees hier meer over <Link to="/behandelingen">mijn trajecten</Link> of plan een <KennismakingLink>vrijblijvende kennismaking</KennismakingLink> in.</p>
        <p>Succes,</p>
        <p>Liefs Danique</p>
        <div className="not-prose my-10 flex items-center gap-5 rounded-xl border border-border/50 p-6">
          <img src={daniqueAbout} alt="Danique Kwakman" width={80} height={80} loading="lazy" decoding="async" className="h-20 w-20 flex-shrink-0 rounded-full object-cover object-top" />
          <div>
            <p className="font-serif text-lg text-foreground">Danique Kwakman</p>
            <p className="text-sm text-muted-foreground">orthomoleculair hormoon- en darmtherapeut</p>
          </div>
        </div>
      </>
  },
  'wat-is-pms': {
    content: <>
        <p className="lead">
          Soms heb je het gevoel dat je twee verschillende versies van jezelf bent. De ene week zit je lekker in je energie, en de andere week ben je emotioneel, moe, opgeblazen of gewoon niet jezelf.
        </p>
        <p>
          Elke maand is het hetzelfde feestje. En dan hoor je ook nog vaak dat het erbij hoort. Dat vind ik niet. PMS komt veel voor, maar je hoeft het er niet zomaar bij te nemen. In deze blog leg ik uit wat PMS is, waar het vandaan kan komen en wat je zelf kunt doen.
        </p>

        <h2>Wat is PMS?</h2>
        <p>
          PMS staat voor premenstrueel syndroom. Het gaat om klachten die je ervaart in de 5 tot 14 dagen vóór je menstruatie en die verdwijnen zodra je begint met bloeden of kort daarna.
        </p>
        <p>
          Hoe heftig het is verschilt per vrouw. Voor de een is het een beetje chagrijnig, voor de ander is het elke maand weer een week waarin alles zwaar voelt.
        </p>

        <h2>Wat zijn de meest voorkomende klachten bij PMS?</h2>
        <ul>
          <li>Prikkelbaarheid en sneller geïrriteerd zijn</li>
          <li>Somberheid, angst, spanning of snel overprikkeld zijn</li>
          <li>Huilbuien zonder duidelijke reden</li>
          <li>Een opgeblazen gevoel</li>
          <li>Gevoelige of pijnlijke borsten</li>
          <li>Hoofdpijn of migraine, wat samen kan hangen met schommelingen in oestrogeen en serotonine</li>
          <li>Cravings, vooral naar zoet of zout</li>
          <li>Minder motivatie en energie, en vermoeidheid</li>
        </ul>
        <p>
          Heb je zulke klachten in zo'n heftige vorm dat je relaties of werk eronder lijden? Dan kan het om PMDD gaan, een ernstigere vorm van PMS. Bespreek dat met je huisarts.
        </p>

        <h2>Waar komt PMS vandaan?</h2>
        <p>
          Dat is de vraag die ik mezelf in mijn praktijk altijd stel. Ik kijk nooit alleen naar je hormonen, maar naar de basis waarop je hormonen moeten functioneren. Dus bijvoorbeeld:
        </p>
        <ul>
          <li>Eet je genoeg of leef je in een vorm van stress of tekort?</li>
          <li>Krijg je voldoende eiwitten en gezonde vetten binnen?</li>
          <li>Hoe is je slaapkwaliteit?</li>
          <li>Hoeveel stress staat er dagelijks op je systeem?</li>
          <li>Zijn er tekorten, bijvoorbeeld aan magnesium of B6, die je zenuwstelsel beïnvloeden?</li>
        </ul>
        <p>
          PMS ontstaat vaak niet ineens. Het kan een signaal zijn dat je lichaam onvoldoende bouwstenen en rust heeft om je cyclus soepel te laten verlopen.
        </p>

        <h2>Wat kun je zelf doen tegen PMS?</h2>
        <ol>
          <li>
            <p><strong>Eet voldoende eiwitten.</strong></p>
            <p>In de week voor je menstruatie kun je gevoeliger zijn voor schommelingen in je bloedsuiker. Bouw je maaltijden op uit eiwitten, vetten en koolhydraten, zodat je lichaam genoeg bouwstoffen heeft.</p>
          </li>
          <li>
            <p><strong>Ondersteun je lever.</strong></p>
            <p>Je lever speelt een rol bij het afbreken van hormonen, zoals oestrogeen. Eet voldoende B-vitamines uit voeding, beperk alcohol en eet veel kruisbloemige groenten zoals broccoli.</p>
          </li>
          <li>
            <p><strong>Eet voeding met magnesium.</strong></p>
            <p>Pure cacao, pompoenpitten en groene bladgroenten zijn goede bronnen.</p>
          </li>
          <li>
            <p><strong>Eet voldoende omega-3.</strong></p>
            <p>Vette vis, walnoten en lijnzaad leveren omega-3-vetten, die een rol spelen bij ontstekingsprocessen.</p>
          </li>
          <li>
            <p><strong>Verlaag je stress en beweeg.</strong></p>
            <p>Veel beweging, rust en training die past bij je cyclusfase helpen je lichaam.</p>
          </li>
        </ol>

        <h2>Wanneer is het goed om hulp te zoeken?</h2>
        <p>
          PMS is niet iets wat je maar moet accepteren. Heb je elke maand klachten die je leven beïnvloeden, dan is het zinvol om uit te zoeken wat er speelt. Dat kan met je huisarts en/of aanvullend met mij om te kijken naar voeding, bloedsuiker, slaap en stress.
        </p>

        <h2>Wil je elke maand weer jezelf voelen?</h2>
        <p>
          Herken je jezelf in deze klachten? Je verdient het om je elke maand goed te voelen, niet maar twee weken van de maand.
        </p>
        <p>
          In mijn 1:1 hormoontraject kijken we naar de basis onder je hormonen: je voeding, bloedsuiker, slaap, stress en cyclus. Ik help je begrijpen wat er bij jou speelt.
        </p>
        <p>
          Lees hier meer over <Link to="/behandelingen">mijn trajecten</Link> of plan een <KennismakingLink>vrijblijvende kennismaking</KennismakingLink> in.
        </p>
        <p>
          Succes,<br />
          Liefs Danique
        </p>

        <div className="not-prose my-10 flex items-center gap-5 rounded-xl border border-border/50 p-6">
          <img src={daniqueAbout} alt="Danique Kwakman" width={80} height={80} loading="lazy" decoding="async" className="h-20 w-20 flex-shrink-0 rounded-full object-cover object-top" />
          <div>
            <p className="font-serif text-lg text-foreground">Danique Kwakman</p>
            <p className="text-sm text-muted-foreground">orthomoleculair hormoon- en darmtherapeut</p>
          </div>
        </div>

        <h2>Lees ook</h2>
        <ul>
          <li><Link to="/blog/bloedsuikerspiegel-uitgelegd">Je bloedsuikerspiegel uitgelegd</Link></li>
        </ul>
      </>
  },
  'pcos-pmos': {
    content: <>
        <p className="lead">
          Een onregelmatige menstruatie, hormonale acne, vermoeidheid, cravings, extra haargroei op plekken waar je dat liever niet hebt en het gevoel dat je lichaam niet doet wat je ervan verwacht, hoe gezond je ook leeft.
        </p>
        <p>
          Voor veel vrouwen is dat de reden dat ze jarenlang van het kastje naar de muur gaan voordat iemand zegt dat het PCOS zou kunnen zijn.
        </p>
        <p>
          Ik weet hoe dat voelt, want na meer dan tien jaar zoeken kwam ik er zelf pas achter dat ik PCOS heb.
        </p>
        <p>
          In deze blog leg ik uit wat PCOS is, hoe je het herkent, wat erachter zit en wat je zelf kunt doen om je klachten te verminderen.
        </p>

        <h2>Wat is PCOS (PMOS)?</h2>
        <p>
          PCOS stond tot voor kort voor polycysteus ovarium syndroom, maar die naam bleek misleidend, omdat er bij de aandoening niet per se cystes in de eierstokken zitten en het veel meer is dan een probleem van de eierstokken.
        </p>
        <p>
          In mei 2026 is de naam daarom internationaal aangepast naar PMOS, wat staat voor polyendocrien metabool ovarium syndroom, een naam die beter weergeeft dat het gaat om een samenspel van hormonen en stofwisseling.
        </p>
        <p>
          De namen worden nog wel eens door de war gehaald, maar PCOS is dus vanaf nu PMOS.
        </p>
        <p>
          Het gaat om een veelvoorkomende aandoening, waarbij de hormonen niet goed op elkaar zijn afgestemd, waardoor de eisprong onregelmatig kan zijn of uitblijft en het lichaam meer mannelijke hormonen aanmaakt dan gewenst.
        </p>
        <p>
          Dat levert bij elke vrouw een ander beeld op en dat is een van de redenen dat het vaak zo lang duurt voordat de diagnose wordt gesteld.
        </p>

        <h2>PCOS symptomen: waar kun je het aan herkennen?</h2>
        <p>
          De klachten verschillen per vrouw en je hoeft niet alle signalen te hebben, maar veelvoorkomende kenmerken zijn:
        </p>
        <p>
          <strong>Cyclus.</strong> Een onregelmatige, lange of uitblijvende menstruatie is het bekendste signaal, en komt voort uit het feit dat de eisprong niet elke maand plaatsvindt.
        </p>
        <p>
          <strong>Huid en haar.</strong> Hormonale acne, een vette huid, haaruitval op het hoofd en extra haargroei op bijvoorbeeld de kin, bovenlip of buik kunnen komen door een verhoogd gehalte aan mannelijke hormonen.
        </p>
        <p>
          <strong>Gewicht en bloedsuiker.</strong> Veel vrouwen met PCOS hebben moeite om af te vallen, bewaren vet vooral rond de buik en merken heftige cravings, energiedips en vermoeidheid, wat vaak samenhangt met een verminderde gevoeligheid voor insuline.
        </p>
        <p>
          <strong>Stemming en energie.</strong> Vermoeidheid, stemmingswisselingen, somberheid en angstklachten komen bij PCOS vaker voor en horen dus ook bij het beeld.
        </p>
        <p>
          <strong>PMS en buik.</strong> Veel vrouwen hebben daarnaast last van PMS, een opgeblazen buik en gevoelige borsten.
        </p>
        <p>
          Heb je een paar van deze klachten, dan betekent dat niet automatisch dat je PCOS hebt, want ook een schildklierprobleem, een ijzertekort of stress kunnen soortgelijke klachten geven.
        </p>
        <p>
          Daarom is onderzoek door een arts belangrijk en die kan je ook een diagnose geven.
        </p>
        <p>
          PCOS/PMOS is niet te genezen, maar er zijn wel mogelijkheden om je klachten te verminderen.
        </p>

        <h2>Hoe wordt PCOS (PMOS) vastgesteld?</h2>
        <p>
          De diagnose wordt gesteld door een arts, meestal je huisarts of een gynaecoloog, op basis van je klachten, je cyclus, lichamelijk onderzoek en bloedonderzoek en soms een echo.
        </p>
        <p>
          Meestal spreekt men van PCOS wanneer er minstens twee van de volgende drie kenmerken zijn: een onregelmatige of uitblijvende eisprong, een verhoogd gehalte aan mannelijke hormonen (zichtbaar aan klachten zoals acne en overbeharing of in het bloed) en een beeld van de eierstokken op de echo.
        </p>
        <p>
          Daarnaast worden andere oorzaken uitgesloten, zoals schildklierproblemen, een te hoog prolactinegehalte en andere hormonale aandoeningen.
        </p>
        <p>
          Welke onderzoeken bij jou passen en wanneer ze het beste kunnen plaatsvinden, bepaalt je arts.
        </p>

        <h2>Wat veroorzaakt PCOS?</h2>
        <p>
          De exacte oorzaak is nog niet volledig bekend, maar het lijkt te gaan om een combinatie van aanleg en leefstijl. Erfelijkheid speelt een rol en bij veel vrouwen is er sprake van insulineresistentie, wat betekent dat het lichaam minder gevoelig is voor het hormoon insuline en er daardoor meer van aanmaakt.
        </p>
        <p>
          Dat extra insuline kan de eierstokken stimuleren om meer mannelijke hormonen aan te maken, wat de eisprong kan verstoren en klachten zoals acne en extra haargroei kan geven.
        </p>
        <p>
          Het is belangrijk om te weten dat insulineresistentie niet bij alle vrouwen met PCOS voorkomt en ook bij slanke vrouwen kan het een rol spelen.
        </p>

        <h2>PCOS en je bloedsuiker</h2>
        <p>
          Daarom is bloedsuiker een van de belangrijkste aangrijpingspunten bij PCOS.
        </p>
        <p>
          Wanneer je bloedsuiker vaak flink stijgt en daalt, maakt je lichaam telkens veel insuline aan en dat kan je klachten versterken, zoals cravings, energiedips, stemmingswisselingen, vetopslag rond je buik en hormonale schommelingen.
        </p>
        <p>
          Zelf merkte ik dat een stabielere bloedsuiker een enorm verschil maakte, ook in de nacht, omdat schommelingen mijn slaap verstoorden en ik moe wakker werd.
        </p>
        <p>
          Wat je kunt doen is regelmatig eten en je maaltijden opbouwen uit eiwitten, vezels, gezonde vetten en koolhydraten, zodat de stijging na het eten rustiger verloopt.
        </p>
        <p>
          Begin je dag met een voedzaam ontbijt, vermijd lange periodes zonder eten gevolgd door een grote maaltijd en kijk kritisch naar snelle suikers en zoete dranken.
        </p>
        <p>
          Lees ook <Link to="/blog/hormoonproof-darmvriendelijke-ontbijtjes">mijn blog met 5 hormoonproof en darmvriendelijke ontbijtjes</Link> voor inspiratie.
        </p>

        <h2>PCOS en zwanger worden</h2>
        <p>
          Doordat de eisprong bij PCOS onregelmatig kan zijn of uitblijft, is PCOS een veelvoorkomende reden voor een verminderde vruchtbaarheid.
        </p>
        <p>
          Dat betekent niet dat zwanger worden onmogelijk is, want veel vrouwen met PCOS worden spontaan of met behulp van behandeling zwanger.
        </p>
        <p>
          Een gezonde leefstijl, een stabiele bloedsuiker en voldoende voedingsstoffen kunnen daarbij ondersteunend zijn.
        </p>
        <p>
          Ook onderzoek naar de balans tussen je hormonen kan hierin fijn zijn ter aanvulling.
        </p>

        <h2>PCOS en voeding: wat kun je doen?</h2>
        <p>
          Er bestaat niet één PCOS-’dieet’ dat voor iedereen werkt, maar een aantal uitgangspunten wordt bij veel vrouwen gesteund door onderzoek.
        </p>
        <p>
          Een eetpatroon met veel groenten, vezelrijke koolhydraten zoals peulvruchten en volkoren producten, voldoende eiwitten, gezonde vetten en weinig sterk bewerkte producten en snelle suikers past goed bij de aanpak van insulineresistentie.
        </p>
        <p>
          Ook voldoende eten is belangrijk, want te streng diëten kan je cyclus en je hormonen juist verder verstoren, wat bij PCOS vaak een valkuil is.
        </p>
        <p>
          Het gaat dus niet om perfect of streng eten, maar om een manier van eten die je lichaam voedt, je bloedsuiker rustiger houdt en die je kunt volhouden.
        </p>
        <p>
          Heb je moeite met je gewicht, het vinden van een passend voedingspatroon of de hormonale balans en wil je hierbij begeleid worden? Plan dan een <KennismakingLink>gratis kennismakingsgesprek</KennismakingLink> in.
        </p>

        <h2>Beweging, slaap en stress bij PCOS</h2>
        <p>
          Beweging helpt je lichaam om beter met insuline om te gaan en een combinatie van krachttraining en wandelen of ander matig intensief bewegen werkt voor veel vrouwen goed, terwijl te veel intensief trainen zonder voldoende herstel je lichaam juist onder druk kan zetten.
        </p>
        <p>
          Slaap is minstens zo belangrijk, want bij structureel slecht slapen stijgen je stresshormonen en raakt je lichaam sneller uit balans en dat beïnvloedt zowel PCOS- als PMS-klachten.
        </p>
        <p>
          Probeer daarom niet alleen voldoende uren te slapen, maar ook de kwaliteit van je slaap serieus te nemen.
        </p>
        <p>
          Dezelfde aandacht verdient je stressniveau, bijvoorbeeld door dagelijks even bij jezelf in te checken wat je nodig hebt, of dat nu rust, beweging, meer voeding of minder prikkels is.
        </p>
        <p>
          Ook leven met je cyclus kan helpen, zeker als je een eisprong hebt, door in de verschillende fases rekening te houden met je energie.
        </p>
        <p>
          Bij PCOS kunnen de fases onregelmatiger zijn, dus gebruik het vooral als hulpmiddel om naar je lichaam te luisteren en niet als strak schema.
        </p>

        <h2>Supplementen bij PCOS</h2>
        <p>
          Over supplementen zoals inositol, vitamine D, omega-3 en magnesium bestaat onderzoek, maar de uitkomsten zijn wisselend en wat voor de één past, hoeft voor de ander niet te kloppen.
        </p>
        <p>
          Veel vrouwen met PCOS hebben bijvoorbeeld een lage vitamine D-waarde en zelf zat ik ook als orthomoleculair therapeut vorig jaar opnieuw te laag, waardoor ik gericht kon bijsturen.
        </p>
        <p>
          Daarom is het slim om je bloedwaarden regelmatig te laten controleren in plaats van te gokken.
        </p>
        <p>
          Gebruik je medicatie, zoals de pil of metformine, bespreek supplementen dan altijd eerst met je arts of apotheker, omdat ze elkaar kunnen beïnvloeden.
        </p>

        <h2>Medische behandeling van PCOS</h2>
        <p>
          Leefstijl is een belangrijk onderdeel, maar het is niet het enige.
        </p>
        <p>
          Afhankelijk van je klachten en wensen bestaan er ook medische opties, zoals hormonale anticonceptie om je cyclus te reguleren, medicatie voor insulineresistentie zoals metformine, middelen tegen acne en overbeharing en behandelingen om een eisprong op gang te brengen bij een kinderwens.
        </p>
        <p>
          Welke optie bij je past, bespreek je met je arts.
        </p>
        <p>
          Bij mij in de praktijk zullen we vooral aan de slag gaan met het aanpassen van je voeding, maar ook naar het optimaliseren van je slaap, leefstijl verbeteringen en nemen we o.a. je eventuele labuitslagen onder de loep.
        </p>
        <p>
          Maak een afspraak bij je huisarts als je langer dan drie maanden niet menstrueert en niet zwanger bent, als je cyclus vaak korter is dan 21 of langer dan 35 dagen, als je snel veel haargroei, haaruitval of acne ontwikkelt, als je klachten hebt zoals veel dorst, vaak plassen of onverklaarbaar gewichtsverlies, als je een kinderwens hebt of als je je somber of angstig voelt.
        </p>
        <p>
          Heb je al een diagnose, dan is het verstandig om je gezondheid periodiek te laten controleren, omdat PCOS samengaat met een hoger risico op bijvoorbeeld diabetes type 2.
        </p>

        <h2>Mijn eigen verhaal</h2>
        <p>
          Na meer dan tien jaar zoeken kwam ik erachter dat ik PCOS heb, en het waren de woorden "je had gelijk, je hebt inderdaad PCOS" die voor zoveel rust zorgden, omdat er zoveel puzzelstukjes op hun plek vielen.
        </p>
        <p>
          Voor mij gaat het niet om een quick fix, maar om kleine dingen die ik elke dag doe: ik check bij mezelf in wat ik nodig heb, ik houd mijn bloedsuiker zo stabiel mogelijk, ik laat jaarlijks mijn bloedwaarden controleren, ik maak van slaap mijn eerste prioriteit en ik leef meer met mijn cyclus.
        </p>
        <p>
          Daardoor merk ik veel minder last van mijn klachten dan vroeger, hoewel het bij mij, zoals bij iedereen, niet altijd perfect gaat, weet ik wel precies wat mijn lijf nodig heeft.
        </p>

        <h2>Hoe ik je kan helpen</h2>
        <p>
          Ik ben Danique Kwakman, orthomoleculair hormoon- en darmtherapeut in Hoorn en online.
        </p>
        <p>
          Na zes jaar als verpleegkundige en mijn eigen zoektocht met PCOS begeleid ik vrouwen met hormonale klachten, darmklachten en schommelingen in hun bloedsuiker.
        </p>
        <p>
          Ik stel geen diagnoses en vervang je huisarts niet, maar ik kijk samen met je naar het hele plaatje van je voeding, bloedsuiker, slaap, stress, darmen en cyclus en naar welk onderzoek zinvol kan zijn, zodat je weer wat meer grip krijgt op je lichaam.
        </p>
        <p>
          In het 1:1 hormoontraject brengen we in drie maanden in kaart wat jouw lichaam nodig heeft en werken we stap voor stap aan meer rust in je cyclus en je energie.
        </p>
        <p>
          Heb je vooral last van je bloedsuiker, dan kijken we daar ook naar.
        </p>
        <p>
          Wil je eerst kijken of het bij je past? Plan dan een <KennismakingLink>kennismakingsgesprek</KennismakingLink>, dan bespreken we samen wat voor jou de beste volgende stap is.
        </p>
        <p className="not-prose">
          <Link to="/behandelingen" className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-3 text-sm text-primary-foreground no-underline hover:bg-primary/90 transition-colors">
            Bekijk het hormoontraject
          </Link>
        </p>

        <div className="not-prose my-10 flex items-center gap-5 rounded-xl border border-border/50 p-6">
          <img src={daniqueAbout} alt="Danique Kwakman" width={80} height={80} loading="lazy" decoding="async" className="h-20 w-20 flex-shrink-0 rounded-full object-cover object-top" />
          <div>
            <p className="font-serif text-lg text-foreground">Danique Kwakman</p>
            <p className="text-sm text-muted-foreground">orthomoleculair hormoon- en darmtherapeut</p>
          </div>
        </div>

        <p>
          <em>Deze blog is bedoeld als algemene informatie en vervangt geen persoonlijk medisch advies.</em>
        </p>
      </>
  },
  'signalen-bloedsuiker-uit-balans': {
    content: <>
        <p className="lead">
          Na je lunch kak je helemaal in en een uur later heb je zin in iets zoets en als je een maaltijd overslaat, word je chagrijnig en trillerig.
        </p>
        <p>
          Dat hoort er niet zomaar bij. Je lichaam geeft signalen af en je bloedsuiker is een van de dingen die hierin meespelen. In deze blog deel ik vijf signalen die kunnen wijzen op een bloedsuiker die flink op en neer gaat.
        </p>

        <h2>Wat gebeurt er als je bloedsuiker schommelt?</h2>
        <p>
          Als je eet, stijgt je bloedsuiker. Je lichaam maakt dan insuline aan, zodat de suiker uit je bloed in je cellen kan komen. Eet je veel snelle koolhydraten, zoals brood, zoetigheid of pasta zonder iets erbij, dan stijgt je bloedsuiker snel en daalt hij daarna ook snel weer.
        </p>
        <p>
          Die daling voel je en kan zich uiten in energiedips, honger, prikkelbaarheid en een wazig hoofd. Bij de meeste mensen blijft dit binnen gezonde grenzen, maar voor veel vrouwen kan dit meespelen bij hormonale disbalans en vermoeidheid.
        </p>
        <p>5 signalen dat je bloedsuikerspiegel uit balans is:</p>

        <h2>1: een dip na het eten</h2>
        <p>
          Je voelt je na je lunch slaperig, zwaar en futloos. Vooral na een maaltijd met veel brood, pasta of rijst kun je zin hebben in een dutje.
        </p>
        <p>
          Een kleine dip in de middag is normaal. Maar komt het elke dag terug en is het zo erg dat je achter je laptop bijna in slaap valt? Dan mag je best verder kijken.
        </p>

        <h2>2: cravings en snel weer honger</h2>
        <p>
          Je hebt trek in iets zoets, ook al heb je net gegeten. Of je hebt binnen een paar uur na een maaltijd alweer honger.
        </p>
        <p>
          Je lichaam kan dan om snelle energie vragen, bijvoorbeeld doordat je bloedsuiker is gezakt. Als je dit herkent, is het slim om te kijken naar de opbouw van je maaltijden.
        </p>

        <h2>3: trillerig of prikkelbaar als je een maaltijd overslaat</h2>
        <p>
          Je wordt chagrijnig, trillerig of misselijk als je een tijd niet eet en je voelt je snel hangry.
        </p>
        <p>
          Dit kan erop wijzen dat je bloedsuiker snel daalt als je een tijd niet eet. Het kan ook andere oorzaken hebben, zoals stress of te weinig slaap. Heb je heftige klachten, zoals sterk zweten, trillen of een flauw gevoel? Laat het dan onderzoeken, want dat kan een andere oorzaak hebben.
        </p>

        <h2>4: 's nachts wakker worden of moe wakker worden</h2>
        <p>
          Je wordt 's nachts wakker, vaak rond dezelfde tijd of je wordt moe wakker ondanks genoeg slaap.
        </p>
        <p>
          Bij sommige mensen kan een daling van de bloedsuiker in de nacht daarbij een rol spelen, vooral na een late maaltijd of alcohol.
        </p>

        <h2>5: een wazig hoofd en moeite met focussen</h2>
        <p>
          Je zoekt naar woorden, kunt je niet concentreren en je hoofd voelt als watten, vooral na het eten of tussen de maaltijden door.
        </p>
        <p>
          Je hersenen gebruiken veel energie en ze zijn gevoelig voor schommelingen in je bloedsuiker.
        </p>

        <h2>Hoe herken je of het echt je bloedsuiker is?</h2>
        <p>
          Dat kun je niet alleen aan je klachten zien. Dezelfde klachten komen ook voor bij bijvoorbeeld een ijzertekort, een schildklierprobleem, slaaptekort of stress. Daarom is het slim om je klachten te bekijken in samenhang.
        </p>
        <p>
          Wil je zien hoe jouw bloedsuiker reageert op eten en stress? Dan kan een glucosesensor een mooie aanvulling zijn om inzicht te krijgen in hoe je glucose gedurende de dag en nacht verloopt.
        </p>

        <h2>Wat kun je zelf doen voor een stabielere bloedsuiker?</h2>
        <p>
          <strong>Eet regelmatig en bouw je maaltijden slim op.</strong> Combineer koolhydraten altijd met eiwitten, vezels en gezonde vetten, zodat je bloedsuiker rustiger stijgt.
        </p>
        <p>
          <strong>Begin je dag met een ontbijt met eiwitten.</strong> Dat legt een stabielere basis voor de rest van je dag. Inspiratie vind je in mijn <Link to="/blog/hormoonproof-darmvriendelijke-ontbijtjes">hormoonproof ontbijtjes</Link>.
        </p>
        <p>
          <strong>Beweeg na het eten.</strong> Een wandeling van 10 minuten helpt je spieren om suiker uit je bloed op te nemen.
        </p>
        <p>
          <strong>Slaap genoeg en let op stress.</strong> Te weinig slaap en veel stress kunnen je lichaam minder gevoelig maken voor insuline.
        </p>
        <p>
          <strong>Wees voorzichtig met alleen zoete snacks.</strong> Combineer iets zoets met noten, yoghurt of een ei, zodat de piek lager blijft.
        </p>

        <h2>Wil je begrijpen wat jouw bloedsuiker met je doet?</h2>
        <p>
          Herken je jezelf in deze signalen en wil je weten waar het bij jou vandaan komt? Dan kijk ik graag met je mee.
        </p>
        <p>
          Samen onderzoeken we hoe je bloedsuiker, stress, slaap en cyclus samenhangen met jouw energie.
        </p>
        <p>
          Lees hier meer over <Link to="/behandelingen">mijn trajecten</Link> of plan een <KennismakingLink>vrijblijvende kennismaking</KennismakingLink> in.
        </p>
        <p>
          Succes,<br />
          Liefs Danique
        </p>
        <div className="not-prose my-10 flex items-center gap-5 rounded-xl border border-border/50 p-6">
          <img src={daniqueAbout} alt="Danique Kwakman" width={80} height={80} loading="lazy" decoding="async" className="h-20 w-20 flex-shrink-0 rounded-full object-cover object-top" />
          <div>
            <p className="font-serif text-lg text-foreground">Danique Kwakman</p>
            <p className="text-sm text-muted-foreground">orthomoleculair hormoon- en darmtherapeut</p>
          </div>
        </div>

        <h2>Lees ook</h2>
        <ul>
          <li><Link to="/blog/bloedsuikerspiegel-uitgelegd">Je bloedsuikerspiegel uitgelegd</Link></li>
        </ul>
      </>
  },
  'bloedsuikerspiegel-uitgelegd': {
    content: <>
        <p className="lead">
          Het is 15.00 uur. Je hebt gewoon geluncht, maar je ogen vallen bijna dicht achter je laptop. Je hoofd voelt wazig en je zoekt in je tas naar die ene verkruimelde Sultana. Daarna ben je even wat fitter en een uurtje later begint het opnieuw.
        </p>
        <p>Herken je dit?</p>
        <ul>
          <li>Je krijgt na de lunch een dip, terwijl je net hebt gegeten.</li>
          <li>Je hebt zin in iets zoets, ook als je geen honger hebt.</li>
          <li>Je wordt trillerig, prikkelbaar of chagrijnig als je een maaltijd overslaat.</li>
          <li>Je wordt 's nachts wakker en kunt moeilijk weer in slaap komen.</li>
          <li>Je voelt je opgeblazen en moe, ook als je gezond eet.</li>
        </ul>
        <p>
          Vaak heeft dit te maken met je bloedsuikerspiegel. Je hoort er steeds meer over: bloedsuiker, insuline, pieken en dips. In deze blog leg ik uit wat er in je lichaam gebeurt als je eet en waarom je je soms na een maaltijd juist slechter voelt.
        </p>
        <aside className="not-prose my-8 rounded-xl border-l-4 border-primary bg-secondary/20 p-6">
          <p className="text-base leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Kort antwoord:</strong> je bloedsuikerspiegel is de hoeveelheid suiker (glucose) in je bloed. Na het eten stijgt hij en je alvleesklier maakt insuline aan, zodat je cellen de suiker kunnen gebruiken. Daarna daalt hij weer. Bij sommige mensen gaat die beweging heftig op en neer, en dat geeft klachten zoals energiedips, cravings en een wazig hoofd. Eten, beweging, slaap en stress bepalen hoe rustig die beweging verloopt.
          </p>
        </aside>

        <h2>Wat is bloedsuiker?</h2>
        <p>
          Bloedsuiker, of glucose, is de brandstof van je lichaam. Je haalt het uit koolhydraten: brood, rijst, pasta, aardappelen, fruit en natuurlijk ook zoetigheid. Je hersenen en spieren gebruiken het de hele dag door om te kunnen werken.
        </p>
        <p>
          Je lichaam probeert de hoeveelheid suiker in je bloed binnen een bepaalde marge te houden. Zakt hij te ver, dan krijg je een energietekort. Blijft hij te lang te hoog, dan is dat niet gezond.
        </p>

        <h2>Wat gebeurt er als je eet?</h2>
        <p>Stel je voor dat je een boterham met jam eet.</p>
        <ol>
          <li>Je bloedsuiker stijgt. Het brood en de jam worden in je darmen afgebroken tot glucose, die in je bloed terechtkomt.</li>
          <li>Je alvleesklier maakt insuline aan. Insuline werkt als een sleutel waarmee je cellen de glucose naar binnen laten.</li>
          <li>Je cellen nemen de suiker op. Je spieren en organen gebruiken de energie, en wat over is wordt opgeslagen in je lever en spieren en daarna als vet.</li>
          <li>Je bloedsuiker daalt weer.</li>
        </ol>
        <div className="not-prose my-8">
          <GlucoseKaart variant="boven" omschrijving="Bloedsuikerverloop dat na het eten stijgt naar 7,7 millimol per liter en binnen het gezonde bereik blijft">
            <figcaption className="flex flex-col justify-center p-6 text-sm leading-relaxed text-muted-foreground">
              Na een maaltijd stijgt je bloedsuiker. Blijft hij binnen het blauwe bereik, dan verloopt die beweging rustig.
            </figcaption>
          </GlucoseKaart>
        </div>
        <p>
          Dit proces gebeurt bij iedereen, na elke maaltijd. Het gaat erom hoe heftig het verloopt en dat wordt bepaald door je maaltijd, leefstijl, wel of geen stress rond de maaltijd en nog veel meer.
        </p>

        <h2>Waarom krijg je een dip?</h2>
        <p>
          Eet je veel snelle koolhydraten, zoals een witte boterham, een koek of een smoothie, zonder eiwitten, vezels of gezonde vetten erbij? Dan stijgt je bloedsuiker snel en maakt je lichaam veel insuline aan. Daarna zakt hij vaak even snel weer.
        </p>
        <p>
          Die daling voel je. Je wordt moe, krijgt trek in iets zoets, wordt prikkelbaar of krijgt een wazig hoofd. Daalt je bloedsuiker te ver, dan probeert je lichaam deze weer omhoog te krijgen. Daarvoor maakt het onder andere stresshormonen zoals adrenaline aan. Dat kan zorgen voor een trillerig, onrustig gevoel, hartkloppingen en plotselinge trek in eten.
        </p>
        <div className="not-prose my-8">
          <GlucoseKaart variant="onder" omschrijving="Bloedsuikerverloop met een snelle piek gevolgd door een daling naar 3,7 millimol per liter, een dip onder het bereik">
            <figcaption className="flex flex-col justify-center p-6 text-sm leading-relaxed text-muted-foreground">
              Na een snelle piek zakt je bloedsuiker hard weg. Dat is het moment waarop je de dip voelt.
            </figcaption>
          </GlucoseKaart>
        </div>
        <p>
          Je lichaam roept snel om nieuwe energie, waardoor je al gauw naar zoetigheid grijpt. Zo kun je in een patroon van pieken en dalen terechtkomen.
        </p>

        <h2>Wat beïnvloedt je bloedsuiker?</h2>
        <p>
          <strong>Wat je eet en hoe je het combineert.</strong> Koolhydraten met eiwitten, vezels en gezonde vetten laten je bloedsuiker rustiger stijgen dan koolhydraten alleen. Een boterham met pindakaas of fruit met yoghurt en noten werkt dus beter dan alleen een boterham met jam.
        </p>
        <p>
          <strong>Wanneer en hoe vaak je eet.</strong> Als je lang niet eet, zakt je bloedsuiker en eet je daarna vaak sneller en meer. Regelmatig eten helpt dus.
        </p>
        <p>
          <strong>Beweging.</strong> Je spieren nemen suiker uit je bloed op, zeker als je na het eten beweegt. Onderzoek laat zien dat lichte beweging na een maaltijd, zoals een wandeling, je bloedsuiker na het eten verlaagt. Een wandeling van 10 minuten is al een goed begin.
        </p>
        <p>
          <strong>Slaap en stress.</strong> Te weinig slaap maakt je cellen minder gevoelig voor insuline. Ook stress heeft invloed op je bloedsuiker, omdat stresshormonen je lichaam suiker laten vrijmaken.
        </p>
        <p>
          <strong>Je cyclus.</strong> Na je eisprong, in de luteale fase, stijgt je progesteron. Dat hormoon maakt je cellen iets minder gevoelig voor insuline, terwijl oestrogeen in de eerste helft van je cyclus juist helpt om suiker goed op te nemen. Onderzoek bij gezonde vrouwen laat zien dat je insuline en insulineresistentie in de luteale fase hoger liggen dan in de eerste helft van je cyclus. Je lichaam heeft dan meer insuline nodig om dezelfde hoeveelheid suiker de cellen in te krijgen.
        </p>
        <p>
          Bij veel vrouwen is dat verschil klein, maar je merkt het vooral als je bloedsuiker toch al snel schommelt. Je voelt het als meer trek in zoet, een sterkere dip na het eten en meer vermoeidheid. Daar komt bij dat je lichaam in deze fase meer energie nodig heeft, waardoor je ook meer honger hebt. Daarom is de week voor je menstruatie vaak extra lastig, en dan helpt het extra om je maaltijden goed op te bouwen met eiwitten, vezels en gezonde vetten. In mijn blog <Link to="/blog/zoete-cravings-luteale-fase">Zoete cravings in je luteale fase: tips + chocolade smoothie</Link> lees je wat je dan kunt eten.
        </p>

        <h2>Wat is insulineresistentie?</h2>
        <p>
          Reageren je cellen minder goed op insuline, dan moet je lichaam meer insuline aanmaken om hetzelfde effect te krijgen. Dat noemen we insulineresistentie. Het komt vaak voor bij PMOS en geeft klachten zoals cravings, vermoeidheid en meer vetopslag rondom je buik. Het is een belangrijke reden om niet alleen naar je gewicht te kijken, maar ook naar hoe je lichaam met suiker omgaat.
        </p>

        <h2>Is een schommelende bloedsuiker hetzelfde als diabetes?</h2>
        <p>
          Nee. Bij diabetes is er een medische diagnose en behandeling. Een bloedsuiker die na het eten stijgt en daalt, heeft bijna iedereen. Bij sommige mensen gaat dat gepaard met klachten, maar dat is geen diagnose. Heb je veel dorst, plas je veel of val je onverklaard af? Laat dat dan bij je huisarts onderzoeken.
        </p>

        <h2>Wat kun je zelf doen?</h2>
        <p>
          <strong>Combineer koolhydraten met eiwitten, vezels en gezonde vetten.</strong> Elke maaltijd en elke snack. Dat is de belangrijkste stap die al veel doet.
        </p>
        <p>
          <strong>Eet regelmatig en sla geen maaltijden over.</strong> Zeker niet je ontbijt en je lunch. Een idee nodig voor je ontbijt? Lees mijn blog <Link to="/blog/hormoonproof-darmvriendelijke-ontbijtjes">Hormoonproof en darmvriendelijke ontbijtjes</Link>.
        </p>
        <p>
          <strong>Beweeg na het eten.</strong> Ook als het maar 10 minuten is.
        </p>
        <p>
          <strong>Zorg voor voldoende slaap en herstelmomenten.</strong> Dat maakt je lichaam gevoeliger voor insuline.
        </p>
        <p>
          <strong>Probeer dit een week:</strong> voeg bij elke maaltijd een eiwitbron toe en wandel na je lunch 10 minuten. Noteer hoe je energie om 15.00 uur is. Ik kan je bijna verzekeren dat je je beter voelt!
        </p>

        <h2>Wil je begrijpen wat jouw bloedsuiker met je doet?</h2>
        <p>
          Herken je dit en wil je weten hoe het bij jou zit? Dan kijk ik graag met je mee. In mijn 1:1 bloedsuikertraject kijken we naar je voeding, slaap, stress en cyclus en bouwen we stap voor stap aan meer rust en energie, zodat je niet meer afhankelijk bent van die dip om 15.00 uur.
        </p>
        <p>
          <Link to="/behandelingen">Lees hier meer over mijn trajecten</Link> of <KennismakingLink>plan een vrijblijvende kennismaking in</KennismakingLink>.
        </p>
        <p>Ik gun je een dag waarin je energie gewoon blijft.</p>
        <p>Succes,</p>
        <p>Liefs Danique</p>

        <div className="not-prose my-10 flex items-center gap-5 rounded-xl border border-border/50 p-6">
          <img src={daniqueAbout} alt="Danique Kwakman, orthomoleculair hormoon- en darmtherapeut" width={80} height={80} loading="lazy" decoding="async" className="h-20 w-20 flex-shrink-0 rounded-full object-cover object-top" />
          <div>
            <p className="font-serif text-lg text-foreground">Danique Kwakman</p>
            <p className="text-sm text-muted-foreground">Orthomoleculair hormoon- en darmtherapeut in Hoorn en online. <Link to="/over-mij" className="text-primary underline">Meer over mij</Link></p>
          </div>
        </div>

        <h2>Lees ook</h2>
        <ul>
          <li><Link to="/blog/zoete-cravings">Zoete cravings: waarom heb je steeds trek in suiker en wat kun je eraan doen?</Link></li>
          <li><Link to="/blog/zoete-cravings-luteale-fase">Zoete cravings in je luteale fase: tips + chocolade smoothie</Link></li>
        </ul>
      </>
  },
  'zoete-cravings': {
    content: <>
        <p className="lead">
          Het is 9 uur 's avonds. Je hebt de hele dag gewerkt, gezorgd en geregeld. Eindelijk zit je op de bank en dan denk je 1 stukje chocola kan wel! Voor je het weet is de reep op en voel je je schuldig.
        </p>
        <p>Herken je dit?</p>
        <ul>
          <li>Je hebt 's middags al trek in iets zoets, ook al heb je net gegeten.</li>
          <li>Je neemt je voor om er vandaag niet aan toe te geven, en om 9 uur lig je er toch in.</li>
          <li>Na het snoepen voel je je heel even beter en daarna moe of chagrijnig.</li>
          <li>Vlak voor je menstruatie is het nog erger.</li>
          <li>Om 15.00u val je in slaap achter je laptop en zoek je naar een gebrokkelde Sultana in je tas.</li>
        </ul>
        <p>
          Je denkt dan misschien dat je gewoon te weinig discipline hebt. Dat is bijna nooit zo. Een craving is een signaal van je lichaam. Als je begrijpt wat het je vertelt, hoef je er niet meer tegen te vechten en kun je er rustig mee omgaan.
        </p>
        <aside className="not-prose my-8 rounded-md border-l-4 border-primary bg-secondary/20 p-6 text-base leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Kort antwoord:</strong> zoete cravings komen vaak door een bloedsuiker die op en neer gaat, te weinig eten of te weinig eiwitten overdag, slaaptekort, stress, gewoontes en emoties. Bij veel vrouwen komt daar hun cyclus nog bovenop. Eet regelmatig met eiwitten, vezels en gezonde vetten, zorg voor voldoende slaap en rust en verbied jezelf niets. Dat laatste maakt cravings vaak juist sterker.
        </aside>

        <h2>Wat is een craving eigenlijk?</h2>
        <p>
          Een craving is een sterke, specifieke behoefte aan een bepaald soort eten, vaak iets zoets. Het verschilt van gewone honger. Honger bouwt langzaam op en is blij met bijna alles. Een craving komt plotseling en wil precies dat ene ding, het liefst nu.
        </p>

        <h2>Je bloedsuiker gaat op en neer</h2>
        <p>
          Eet je een ontbijt met vooral snelle koolhydraten, zoals een croissant, witbrood met jam of een smoothie? Dan schiet je bloedsuiker snel omhoog. Je lichaam maakt daarna insuline aan om die suiker weer de cellen in te brengen, en je bloedsuiker zakt vaak net zo snel weer terug. Die val voel je als trek in iets zoets, soms samen met trillerigheid, een dipje of een kort lontje. Je eet dan weer iets zoets, je bloedsuiker stijgt weer en zo draai je rond.
        </p>
        <p>
          Veel vrouwen met hormonale klachten herkennen dit patroon, omdat een schommelende bloedsuiker en je hormonen elkaar beïnvloeden. Meer rust in je bloedsuiker geeft dus ook meer rust in je cravings.
        </p>

        <h2>Je eet overdag te weinig</h2>
        <p>
          Een klein ontbijt, een salade als lunch en tussendoor een kop koffie. Dat klinkt gezond, maar je lichaam bent een volwassen vrouw die ook mag eten als een volwassen vrouw. Als je overdag te weinig eet dan wil je lichaam dat ‘s avonds in halen.
        </p>
        <p>
          Ook te weinig eiwitten speelt mee. Eiwitten zorgen ervoor dat je langer verzadigd blijft. Eet je ze niet of te weinig, dan heb je sneller weer trek. Dit komt omdat je bleodsuiker spiegel minder stabiel blijft met onvoldoende eiwitten.
        </p>

        <h2>Je slaapt slecht</h2>
        <p>
          Na een korte nacht heb je meer honger en vooral meer zin in zoet en vet. Dat merk je waarschijnlijk zelf ook. Na een nacht van slecht slapen grijp je sneller naar koffie en een koekje. Je lichaam zoekt dan snelle energie om de dag door te komen. Slaaptekort maakt je bloedsuiker bovendien minder stabiel, waardoor de cravings nog sterker worden.
        </p>

        <h2>Je hebt stress</h2>
        <p>
          Als je veel aan je hoofd hebt, zoek je troost. Zoet werkt dan even als een beloning en maakt je spanning dat moment lichter. Ook je stresshormoon cortisol speelt daarbij een rol. Het probleem is dat die rust maar kort duurt. Daarna heb je weer stress en weer trek.
        </p>
        <p>
          Als je dit herkent, helpt het om niet alleen naar je eten te kijken, maar ook naar wat er in je dag aan spanning zit.
        </p>

        <h2>Je cyclus speelt een grote rol</h2>
        <p>
          In de week voor je menstruatie, de luteale fase, hebben veel vrouwen meer trek en meer zin in zoet. Je lichaam heeft in die fase meer energie nodig en je bloedsuiker en stemming zijn gevoeliger. Het is dus niet raar dat je dan meer zin hebt in chocola. Wil je hier meer over weten en wil je gelijk een gezond snackje maken? Lees dan mijn blog <Link to="/blog/zoete-cravings-luteale-fase">Zoete cravings in je luteale fase: tips + chocolade smoothie</Link>.
        </p>

        <h2>Is het niet gewoon een tekort aan magnesium?</h2>
        <p>
          Dit hoor je vaak, vooral bij trek in chocola. Pure chocolade bevat wel magnesium en voeding met magnesium is zinvol voor veel mensen. Kies dus ook regelmatig voor magnesiumrijke voeding, zoals:
        </p>
        <ul>
          <li>Pure chocolade (70% of meer)</li>
          <li>Noten en pitten, zoals amandelen, cashewnoten en pompoenpitten</li>
          <li>Groene bladgroenten, zoals spinazie</li>
          <li>Peulvruchten, zoals kikkererwten en linzen</li>
          <li>Havermout en andere volkoren producten</li>
          <li>Avocado en banaan</li>
        </ul>

        <h2>Wat kun je doen bij zoete cravings?</h2>
        <p><strong>Eet regelmatig en genoeg.</strong> Begin je dag met een ontbijt met eiwitten en zorg dat je lunch echt voedt. Dat verandert vaak meer dan suiker schrappen.</p>
        <p><strong>Combineer koolhydraten met eiwitten, vezels en vetten.</strong> Bijvoorbeeld fruit met yoghurt en noten, of een boterham met pindakaas. Je bloedsuiker stijgt dan rustiger en je houdt het langer vol.</p>
        <p><strong>Zorg voor slaap en rust.</strong> Dat heeft meer invloed op je trek dan je denkt.</p>
        <p><strong>Ontdek je trigger.</strong> Houd een week bij wanneer je trek hebt en wat er op dat moment speelt. Is het honger, vermoeidheid, stress of je cyclus? Als je weet waar het vandaan komt, weet je ook wat je nodig hebt.</p>
        <p>
          Heb je zin in iets zoets? Dan heb ik een <Link to="/e-book-weekmenu">gratis weekmenu</Link> gemaakt, met recepten die je lichaam ondersteunen. Bekijk ook mijn <Link to="/blog/zoete-cravings-luteale-fase">gezonde chocolade smoothie</Link>.
        </p>

        <h2>Wanneer is het tijd om hulp te zoeken?</h2>
        <p>
          Heb je elke dag last van cravings, lukt het je niet om er zelf grip op te krijgen of voel je je er moe, opgeblazen of onrustig door? Dan is het goed om samen te kijken naar wat er bij jou speelt. Je hoeft dit niet alleen uit te zoeken.
        </p>
        <p>
          Bij mijn cliënten zie ik vaak dat cravings niet los staan van de rest: een bloedsuiker die op en neer gaat, een cyclus die uit balans is, een darm die niet lekker werkt, te weinig slaap of te veel stress. Het is meestal een samenspel. Als je dat samen in kaart brengt, worden cravings vanzelf rustiger.
        </p>

        <h2>Wil je begrijpen wat jouw cravings je vertellen?</h2>
        <p>
          Herken je dit en wil je weten wat er bij jou speelt? Dan kijk ik graag met je mee naar je voeding, bloedsuiker, slaap, stress en cyclus. Zo ontdek je waarom jouw lichaam vraagt om zoet en wat het echt nodig heeft.
        </p>
        <p>
          <Link to="/behandelingen">Lees hier meer over mijn trajecten</Link> of <KennismakingLink>plan een vrijblijvende kennismaking in</KennismakingLink>.
        </p>
        <p>
          Succes,<br />
          Liefs Danique
        </p>
      </>
  },
  'zoete-cravings-luteale-fase': {
    content: <>
        <p className="lead">
          Zit je in je luteale fase en heb je last van <Link to="/blog/zoete-cravings">zoete cravings</Link>? Het ene moment gaat het prima en het volgende moment sta je met je hoofd in de koekjestrommel, of ligt er standaard chocola in huis. Dan ben je echt niet de enige, en het zegt niets over je wilskracht.
        </p>

        <h2>Waarom heb je zoveel zin in zoet vóór je menstruatie?</h2>
        <p>
          Je luteale fase is de periode tussen je eisprong en je menstruatie. Na je eisprong stijgt progesteron en daalt oestrogeen. Je lichaam heeft in die weken meer brandstof nodig.
        </p>
        <p>
          Ook je bloedsuiker reageert in deze fase vaak gevoeliger. Daardoor heb je de dagen voor je menstruatie vaak meer trek, grijp je sneller naar iets zoets en gaat je energie meer op en neer.
        </p>

        <h2>Zoete cravings in je luteale fase zijn een signaal van je lijf</h2>
        <p>
          Je lichaam vraagt om energie. Het verlangen naar chocola is dus geen karakterzwakte. Waar het om gaat, is hoe je op dat signaal reageert.
        </p>
        <p>
          Als je die zin in zoet negeert of probeert te onderdrukken, bouwt dat vaak alleen maar op. En een zak koekjes geeft je even een piek, waarna je weer inzakt en nog vermoeider op de bank ligt.
        </p>

        <h2>Wat kun je eten bij zoete cravings in je luteale fase?</h2>
        <p>
          Het helpt om iets zoets te combineren met eiwit, gezonde vetten en vezels, zodat je langer verzadigd blijft en je energie stabieler blijft. Eet daarnaast genoeg en sla je ontbijt niet over, want voor veel vrouwen is lang niet eten een stressprikkel, wat kan zorgen voor meer cravings later op de dag. Schrap ook geen koolhydraten: havermout, aardappelen en fruit mogen er gewoon in.
        </p>

        <h2>Mag je chocola eten in je luteale fase?</h2>
        <p>
          Je hoeft jezelf niks te ontzeggen! Kies bij voorkeur cacao of pure chocola, omdat dit rijk is aan magnesium en dat kun je in deze fase goed gebruiken.
        </p>
        <p>
          Daarom maakte ik deze smoothie. Hij smaakt als een toetje, is in 5 minuten klaar en geeft je iets te eten waar je lichaam echt wat aan heeft.
        </p>

        <h2>Gezonde chocolade smoothie</h2>
        <p>Bereidingstijd: 5 minuten | Porties: 1</p>
        <p><strong>Ingrediënten:</strong></p>
        <ul>
          <li>1 banaan</li>
          <li>1 eetlepel cacaopoeder</li>
          <li>1 eetlepel amandelpasta</li>
          <li>2 eetlepels yoghurt</li>
          <li>1 eetlepel lijnzaad (zelfgemalen)</li>
          <li>1 theelepel Ceylon kaneel</li>
          <li>Optioneel: een halve courgette (je proeft er echt niks van!)</li>
        </ul>
        <p><strong>Bereiding:</strong></p>
        <ol>
          <li>Snijd ¾ van de banaan af en doe dit in de blender. Bewaar ¼ voor later.</li>
          <li>Doe de cacaopoeder, amandelpasta, lijnzaad, Ceylon kaneel en eventueel de halve courgette in de blender. Voeg yoghurt toe naar gewenste dikte. Mix alles tot een glad geheel.</li>
          <li>Schenk de smoothie in een mooi glas.</li>
          <li>Snijd de overige ¼ van de banaan in plakjes.</li>
          <li>Leg de plakjes banaan op de smoothie en top eventueel af met wat chiazaadjes of cacaonibs.</li>
          <li>Je smoothie is nu klaar! Eet hem met een lepel in plaats van hem te drinken.</li>
        </ol>
        <p>
          <strong>Tip:</strong> Voor een goede vertering wil je graag goed kauwen op je maaltijden en dus ook op je smoothie. Dit voorkomt een opgeblazen buik. Het liefst gooi je daarom wat toppings over je smoothie: extra fruit, wat nootjes of cacaonibs.
        </p>

        <p>
          Je hoeft jezelf niks te ontzeggen wanneer je zoete cravings ervaart tijdens je menstruatie. Om je daarbij te helpen heb ik iets voor je gemaakt:
        </p>
        <ul>
          <li>Recepten die je energie geven, in plaats van dat je na een zak koekjes nog vermoeider op de bank ligt</li>
          <li>Not-guilty recepten, zonder bergen suiker, darmvriendelijk en hormoonproof</li>
          <li>Snacks die je gemakkelijk en snel in elkaar draait</li>
        </ul>
        <p>
          In mijn gratis weekmenu vind je 15 recepten voor ontbijt, lunch en diner, inclusief complete boodschappenlijst.
        </p>
        <p className="not-prose">
          <Link to="/e-book-weekmenu" className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-3 text-sm text-primary-foreground no-underline hover:bg-primary/90 transition-colors">
            Ontvang gratis e-book
          </Link>
        </p>

        <h2>Lees ook</h2>
        <ul>
          <li><Link to="/blog/zoete-cravings">Zoete cravings: waarom heb je steeds trek in suiker en wat kun je eraan doen?</Link></li>
        </ul>
      </>
  },
  'hormoonproof-darmvriendelijke-ontbijtjes': {
    content: <>
        <p className="lead">
          Heb je last van vermoeidheid, een opgeblazen buik, hormonale klachten of energiedips gedurende de dag?
        </p>

        <p>Voeding is een echt medicijn als je het op de juiste manier inzet!</p>

        <p>
          Zodra je de stap hebt gezet om te gaan werken aan je hormonale gezondheid en je darmgezondheid kan dat best wel overwhelming zijn.
        </p>

        <p>
          Ik weet dat zelf nog zo goed van toen ik net begon! Daarom ga ik die overwhelm wegnemen.
        </p>

        <p>
          Wat moet je nu wel eten? Wat juist niet? En waar begin je als je meer energie wilt, je hormonen wilt ondersteunen en tegelijkertijd je darmgezondheid wilt verbeteren?
        </p>

        <p>Het hoeft niet ingewikkeld te zijn.</p>

        <p>
          In mijn praktijk start ik vaak met het optimaliseren van het ontbijt. Een voedzaam ontbijt helpt namelijk om je bloedsuikerspiegel stabiel te houden, ondersteunt de aanmaak en balans van hormonen en geeft je lichaam de voedingsstoffen die het nodig heeft om energie aan te maken.
        </p>

        <p>
          In deze blog deel ik 5 van mijn favoriete hormoonproof ontbijtjes. Ze zijn voedzaam, makkelijk te maken en ondersteunen zowel je hormonen als je darmen.
        </p>

        <h2>Waarom een hormoonproof ontbijt zo belangrijk is</h2>
        <p>Je eerste maaltijd van de dag zet de toon voor de rest van je dag.</p>
        <p>
          Als je ontbijt voornamelijk bestaat uit snelle suikers of weinig voedingsstoffen bevat, ontstaat er vaak een piek in je bloedsuikerspiegel gevolgd door een energiedip.
        </p>
        <p>
          Dit kan zorgen voor meer trek, cravings, vermoeidheid en op de lange termijn zelfs bijdragen aan hormonale disbalansen.
        </p>
        <p>Een hormoonproof ontbijt bevat daarom altijd een combinatie van:</p>
        <ul>
          <li>Eiwitten</li>
          <li>Gezonde vetten</li>
          <li>Vezels</li>
          <li>Langzame koolhydraten</li>
        </ul>
        <p>
          Deze combinatie zorgt voor een stabielere energie, een verzadigd gevoel en ondersteuning van je hormonen en darmgezondheid.
        </p>

        <h2>1. Mango chiapudding</h2>
        <h3>Ingrediënten (1 p)</h3>
        <ul>
          <li>200 ml (amandel) melk</li>
          <li>3 eetlepels chiazaad</li>
          <li>2 eetlepels Griekse yoghurt van Dodoni</li>
          <li>Een handje mango</li>
          <li>Een handje granola</li>
          <li>1 banaan</li>
        </ul>
        <h3>Bereiding</h3>
        <ol>
          <li>Voeg de chiazaad toe aan een afsluitbaar bakje</li>
          <li>Voeg vervolgens de amandelmelk en Griekse yoghurt toe en roer het geheel goed door</li>
          <li>Zet het bakje in de koelkast en laat dit minimaal 15 minuten staan. Heb je in de ochtend weinig tijd? Dan kun je dit ook de avond van tevoren alvast voorbereiden</li>
          <li>Snijd de mango en pureer deze tot een gladde mousse</li>
          <li>Haal de chiapudding uit de koelkast en verdeel de mango, granola en banaan eroverheen</li>
        </ol>
        <p>
          <strong>Waarom dit ontbijt hormoonproof is</strong><br />
          Chiazaad bevat vezels en omega 3-vetzuren die bijdragen aan een gezonde darmen en een stabielere bloedsuikerspiegel. In combinatie met yoghurt en fruit ontstaat een voedzaam ontbijt dat zorgt voor een lange verzadiging.
        </p>

        <h2>2. Shakshuka</h2>
        <h3>Ingrediënten (2 personen)</h3>
        <ul>
          <li>4 eitjes</li>
          <li>1 courgette</li>
          <li>2 punt paprika's</li>
          <li>Tomatenblokjes uit blik</li>
          <li>3 tomaten</li>
          <li>Feta hoeveelheid naar smaak</li>
          <li>1 ui</li>
          <li>Een paar teentjes knoflook</li>
          <li>1 blikje tomaten puree</li>
          <li>Kruiden naar keuze</li>
          <li>Zuurdesem brood</li>
        </ul>
        <h3>Bereiding</h3>
        <ol>
          <li>Snij alle groente, de ui en de knoflook</li>
          <li>Fruit de ui en knoflook en voeg vervolgens de tomaten puree toe</li>
          <li>Bak de courgette</li>
          <li>Voeg de overige groente toe en bak dit nog eventjes</li>
          <li>Voeg kruiden toe naar keuze</li>
          <li>Als de groente gaar begint te worden, maak je per ei een kuiltje en breek je daarin het eitje</li>
          <li>Plaats een deksel op de pan om de eitjes te laten stollen</li>
          <li>Als de eitjes gestold zijn verdeel je de shakshuka over 2 borden (of 1 portie in een afsluitbaar bakje)</li>
          <li>Verdeel de tonijn en verkruimel je de feta over je bord heen</li>
        </ol>
        <p>
          <strong>Waarom dit ontbijt hormoonproof is</strong><br />
          Eitjes zijn lekker hoog in eiwitten die belangrijk zijn voor de aanmaak van hormonen en neurotransmitters. De grote hoeveelheid groenten ondersteunt daarnaast je darmgezondheid en ontgifting.
        </p>

        <h2>3. Zoete aardappel pannenkoekjes</h2>
        <h3>Ingrediënten (2 personen)</h3>
        <ul>
          <li>250 gram zoete aardappel</li>
          <li>180 gram havermout</li>
          <li>250 ml amandelmelk</li>
          <li>2 eieren</li>
          <li>1 theelepel kaneel</li>
          <li>1 theelepel bakpoeder</li>
          <li>1 eetlepel amandelpasta</li>
        </ul>
        <h3>Bereiding</h3>
        <ol>
          <li>Bak de zoete aardappel in de oven op 180 graden tot deze beetgaar is</li>
          <li>Doe ondertussen de havermout in je blender en mix dit tot het glad gemixt is. (super snelle manier om havermeel te maken)</li>
          <li>Voeg vervolgend de amandelmelk, de eitjes, kaneel, bakpoeder en amandelpasta toe en mix het geheel</li>
          <li>Ondertussen kan je de zoete aardappel uit de oven halen en voeg deze ook toe aan het beslag. Mix het geheel nog even goed glad</li>
          <li>Verwarm een pan met boter of olie en bak de pannenkoekjes goud bruin</li>
          <li>Leg de pannenkoekjes op je bord en voeg je favo toppings toe</li>
        </ol>
        <p>Mijn favoriete toppings zijn:</p>
        <ul>
          <li>Aardbeien</li>
          <li>Griekse yoghurt</li>
          <li>Hennepzaad</li>
          <li>Amandelen</li>
          <li>Amandelpasta</li>
        </ul>
        <p>
          <strong>Waarom dit ontbijt hormoonproof is</strong><br />
          Zoete aardappel bevat langzame koolhydraten die zorgen dat er langzaam energie wordt afgegeven. Dit in combinatie met de eiwitten uit eitjes en Griekse yoghurt en gezonde vetten voorkom je grote schommelingen in je bloedsuiker. Een stabiele bloedsuikerspiegel is de basis van een stabiele hormoon balans.
        </p>

        <h2>4. Baked oats met frambozen</h2>
        <h3>Ingrediënten (1 persoon)</h3>
        <ul>
          <li>1 banaan</li>
          <li>1 ei</li>
          <li>40 gram havermout</li>
          <li>70 ml amandelmelk</li>
          <li>1 theelepel bakpoeder</li>
          <li>Een halve theelepel vanille-extract</li>
          <li>1 theelepel kaneel</li>
          <li>Een handje frambozen</li>
          <li>1 eetlepel notenpasta</li>
        </ul>
        <h3>Bereiding</h3>
        <ol>
          <li>Prak de banaan in een schaaltje die ook in de oven mag</li>
          <li>Breek het ei in het schaaltje</li>
          <li>Voeg de havermout, melk, kaneel, bakpoeder en vanille toe en mix goed door elkaar</li>
          <li>Voeg de frambozen en notenpasta toe</li>
          <li>Bak het geheel ongeveer 20 minuten op 180 graden</li>
          <li>Ik vind het lekker om af te toppen met wat Griekse yoghurt</li>
        </ol>
        <p>
          <strong>Waarom dit ontbijt hormoonproof is</strong><br />
          Havermout bevat oplosbare vezels die je darmbacteriën voeden en bijdragen aan een stabielere bloedsuikerspiegel. De combinatie van vezels uit onder andere de frambozen, eiwitten en gezonde vetten helpt om je energie langer vast te houden.
        </p>

        <h2>5. Carrot Cake Overnight Oats</h2>
        <h3>Ingrediënten (1 persoon)</h3>
        <ul>
          <li>1 à 2 wortels</li>
          <li>40 gram havermout</li>
          <li>250 ml amandelmelk</li>
          <li>1 eetlepel chiazaad</li>
          <li>1 eetlepel lijnzaad</li>
          <li>Een paar eetlepels Griekse yoghurt</li>
          <li>1 theelepel Ceylon kaneel</li>
          <li>Optioneel: 1 schepje eiwitpoeder zonder troep</li>
          <li>Een handje walnoten</li>
        </ul>
        <h3>Bereiding</h3>
        <ol>
          <li>Rasp de wortels en houd een klein beetje apart voor de topping.</li>
          <li>Voeg de geraspte wortel, havermout, amandelmelk, chiazaad, gemalen lijnzaad, kaneel en eventueel het eiwitpoeder toe aan een afsluitbaar bakje.</li>
          <li>Voeg een paar eetlepels Griekse yoghurt toe en roer alles goed door.</li>
          <li>Zet het bakje een nacht in de koelkast.</li>
          <li>Top de volgende ochtend af met extra Griekse yoghurt, de achtergehouden geraspte wortel en een handje walnoten.</li>
        </ol>
        <p>
          <strong>Waarom dit ontbijt hormoonproof is</strong><br />
          Dit ontbijt bevat mega vezels uit havermout, chiazaad, lijnzaad én rauwe wortel. Vezels ondersteunen een gezonde darmflora en helpen je lichaam bij het afvoeren van overtollige hormonen via de ontlasting.
        </p>
        <p>
          Rauwe wortel bevat daarnaast unieke vezels die zich kunnen binden aan overtollig oestrogeen in de darm. Een teveel aan oestrogeen wordt regelmatig in verband gebracht met klachten zoals PMS, gevoelige borsten en hormonale migraine.
        </p>
        <p>
          De walnoten leveren gezonde omega 3-vetzuren die bijdragen aan gezonde hersenen en een gezonde ontstekingsbalans. Dankzij de combinatie van eiwitten, gezonde vetten, vezels en langzame koolhydraten geeft dit ontbijt langdurige energie én een verzadigd gevoel.
        </p>

        <h3>Bekijk hoe ik dit recept maak</h3>
        <p>
          Bekijk de video waarin ik stap voor stap laat zien hoe je deze Carrot Cake Overnight Oats maakt:{' '}
          <a href="https://www.instagram.com/p/DZkBhZFspl5/" target="_blank" rel="noopener noreferrer">
            bekijk de video op Instagram
          </a>.
        </p>

        <h2>Gezond eten hoeft niet ingewikkeld te zijn</h2>
        <p>Om gezond te eten hoef je niet elke dag opnieuw het wiel uit te vinden.</p>
        <p>Ik adviseer mijn klanten altijd om 3 favo ontbijtjes te kiezen die je lekker afwisselt.</p>
        <p>
          Ontbijtjes die je echt heel lekker vindt, die goed voelen voor jouw lichaam en die passen binnen jouw routine. Wissel deze af gedurende de week.
        </p>
        <p>
          Zo creëer je rust, maak je gezonde keuzes makkelijker en bouw je stap voor stap aan meer energie, een betere darmgezondheid en een sterkere hormoonbalans.
        </p>
        <p>
          Kan je wel wat inspiratie gebruiken? <Link to="/recepten">Klik hier voor meer van mijn recepten.</Link> Of bestel{' '}
          <Link to="/webshop/nourish-your-body">het e-book met 50+ hormoonproof recepten</Link> voor een compleet weekmenu vol cyclusgerichte ontbijtjes.
        </p>


        <h2>Wil je ontdekken welke voeding jouw hormonen en darmen écht ondersteunt?</h2>
        <p>
          Loop je vast in vermoeidheid, darmklachten, hormonale disbalans of heb je het gevoel dat je van alles probeert zonder blijvend resultaat? Dan kijk ik graag met je mee!
        </p>
        <p>
          Samen onderzoeken we waar jouw klachten vandaan komen en wat jouw lichaam nodig heeft om weer in balans te komen.
        </p>
        <p>
          <Link to="/behandelingen">Lees hier meer over mijn trajecten</Link> of <Link to="/kennismaking">plan een vrijblijvende kennismaking in</Link>.
        </p>

        <p>
          Succes,<br />
          Liefs Danique
        </p>
      </>
  },
  'wat-je-ontlasting-zegt-over-je-gezondheid': {
    content: <>
        <p className="lead">
          Laten we eerlijk zijn… de meeste mensen trekken de wc door zonder ook maar één keer te kijken.
        </p>

        <p>Zonde…</p>

        <p>
          Want je ontlasting is misschien wel de meest eerlijke vorm van feedback die je lichaam je iedere dag geeft.
        </p>

        <p>
          Toen ik zelf begon met het herstellen van mijn darmen, had ik gewild dat iemand me dit eerder had verteld. Ik had signalen veel eerder herkend en eerder aan de bel kunnen trekken.
        </p>

        <p>
          Daarom deel ik vandaag de 3 belangrijkste dingen die je moet weten over je ontlasting.
        </p>

        <h2>1. De kleur van je ontlasting zegt meer dan je denkt</h2>
        <p>
          Een gezonde ontlasting is meestal mooi middelbruin. Dat betekent dat gal en je spijsvertering hun werk goed doen.
        </p>
        <p>
          Maar ook andere kleuren kunnen waardevolle informatie geven.
        </p>

        <h3>🤎 Bruin</h3>
        <p>
          Dit is wat je het liefst ziet. Je vertering en galproductie lijken dan meestal goed te verlopen.
        </p>

        <h3>💛 Geel</h3>
        <p>
          Gele ontlasting kan wijzen op een minder goede vetvertering of een snelle doorloop door de darm. Dit zie je bijvoorbeeld bij langdurige stress, een voedingspatroon met veel vet en suiker of wanneer je lever of gal minder optimaal functioneren.
        </p>

        <h3>💚 Groen</h3>
        <p>
          Groene ontlasting ontstaat vaak doordat voeding sneller door de darm gaat of doordat je veel groene bladgroenten hebt gegeten. Soms kan een bacteriële infectie ook een rol spelen.
        </p>

        <h3>🖤 Zwart of heel donker</h3>
        <p>
          Dit kan komen door voeding, ijzersupplementen of bepaalde medicijnen. Maar zwarte ontlasting kan ook wijzen op oud bloed. Neem daarom altijd contact op met je huisarts om dit te bespreken.
        </p>

        <h2>2. Hoe vaak je poept is minstens zo belangrijk</h2>
        <p>
          Veel mensen denken dat drie keer per week normaal is.
        </p>
        <p>
          Vanuit mijn orthomoleculaire visie streven we liever naar minimaal één keer per dag. Je lichaam is namelijk continu bezig met het afvoeren van afvalstoffen. Een deel daarvan verlaat je lichaam via je ontlasting.
        </p>
        <p>
          Wanneer ontlasting te lang blijft zitten, kunnen afvalstoffen opnieuw worden opgenomen. Dat kan bijdragen aan klachten zoals:
        </p>
        <ul>
          <li>een opgeblazen gevoel</li>
          <li>vermoeidheid</li>
          <li>hormonale klachten</li>
          <li>huidproblemen</li>
          <li>hoofdpijn</li>
        </ul>
        <p>
          Poepen is dus letterlijk een belangrijk onderdeel van je natuurlijke detoxproces.
        </p>

        <h2>3. De vorm van je ontlasting vertelt hoe het met je darmen gaat</h2>
        <p>
          Niet alleen de kleur en frequentie zijn belangrijk. Ook de vorm geeft veel informatie.
        </p>
        <p>
          De welbekende Bristol Stool Chart zette ik voorheen in toen ik nog werkzaam was als verpleegkundige, maar ook nu zet ik hem dagelijks in bij klanten in mijn praktijk.
        </p>

        <h3>De Bristol Stool Chart</h3>
        <p>
          De Bristol Stool Chart verdeelt ontlasting in zeven verschillende types.
        </p>

        <p><strong>Type 1 – Losse harde keutels</strong><br />
          Vaak een teken van verstopping.
        </p>
        <p><strong>Type 2 – Worstvormig maar bobbelig</strong><br />
          Nog steeds aan de harde kant; vaak te weinig vocht, vezels of beweging.
        </p>
        <p><strong>Type 3 – Worstvormig met scheurtjes</strong><br />
          Vrijwel perfect.
        </p>
        <p><strong>Type 4 – Gladde, zachte 'boomstam'</strong><br />
          Dit is de ideale ontlasting. Goed gevormd, soepel en makkelijk uit te scheiden.
        </p>
        <p><strong>Type 5 – Zachte klontjes</strong><br />
          Kan wijzen op iets te snelle darmpassage.
        </p>
        <p><strong>Type 6 – Brijachtige ontlasting</strong><br />
          Vaak een teken dat voeding te snel door de darm gaat of dat de darm geïrriteerd is.
        </p>
        <p><strong>Type 7 – Waterdun</strong><br />
          Diarree. Hierbij is het belangrijk om te kijken naar mogelijke oorzaken zoals een infectie, voedselintolerantie of darmontsteking.
        </p>

        <p>
          Het doel? <strong>Type 3 of 4.</strong>
        </p>

        <figure className="my-8">
          <img width={1748} height={899}
            src={bristolStoolChart}
            alt="Bristol Stool Chart met de zeven ontlastingstypes"
            className="w-full rounded-xl border border-border/40"
            loading="lazy"
          />
          <figcaption className="text-center text-sm text-muted-foreground mt-2">
            De Bristol Stool Chart
          </figcaption>
        </figure>

        <h2>Let ook op deze signalen</h2>
        <p>
          Naast kleur en vorm zijn er nog andere dingen waar je op mag letten.
        </p>

        <h3>Onverteerde voedselresten</h3>
        <p>
          Zie je regelmatig stukjes groente, noten of andere voeding terug? Dat kan betekenen dat voeding onvoldoende wordt afgebroken. Dit kan samenhangen met een lage maagzuurproductie, een verminderde enzymwerking of te snel eten.
        </p>

        <h3>Slijm</h3>
        <p>
          Een klein beetje slijm kan normaal zijn. Zie je regelmatig veel slijm? Dan kan dit wijzen op irritatie of ontsteking van de darmwand.
        </p>

        <h3>Een extreem sterke geur</h3>
        <p>
          Ontlasting ruikt natuurlijk nooit naar bloementjes. Maar het kan wijzen op een verstoorde darmflora of een minder goede vertering van eiwitten en vetten.
        </p>

        <p>
          <em>Je ontlasting is het eerlijkste feedbacksysteem van je lijf.</em>
        </p>

        <h2>Wil jij ontdekken wat jouw darmen je proberen te vertellen?</h2>
        <p>
          Heb je regelmatig last van een opgeblazen buik, obstipatie, diarree, vermoeidheid, hormonale klachten of wisselende ontlasting? Dan is de kans groot dat je darmen aandacht nodig hebben.
        </p>
        <p>
          In mijn 6 maanden durende darmhersteltraject kijken we niet alleen naar de symptomen, maar vooral naar de oorzaak. Stap voor stap werken we aan het herstellen van je darmgezondheid, zodat je meer energie krijgt, je hormonen beter in balans komen en je lichaam weer kan doen waar het voor gemaakt is.
        </p>

        <p>
          <Link to="/darmtraject">Klik hier om meer te lezen over het 1:1 darmtraject.</Link>
        </p>

        <p>
          Succes,<br />
          Liefs Danique
        </p>
      </>
  },
  'darmen-gezond-houden-5-tips': {
    content: <>
        <p className="lead">
          Je darmen worden niet voor niets je tweede brein genoemd.
        </p>

        <h2>Wist je dat?</h2>
        <ul>
          <li>Je hersenen en je darmen de hele dag signalen naar elkaar sturen en communiceren met elkaar. Dat betekent dat wat er in je darmen gebeurt, invloed kan hebben op je energie, stemming en hoe je je voelt.</li>
          <li>Ongeveer 70% van je immuunsysteem zich in en rondom je darmen bevindt.</li>
          <li>Darmbacteriën een belangrijke rol spelen bij de aanmaak van verschillende neurotransmitters, waaronder serotonine.</li>
        </ul>

        <p>
          Misschien herken je het ook wel dat wanneer je gespannen bent, je dat direct voelt in je buik. Maar het werkt ook andersom. Wanneer je darmgezondheid uit balans is, kan dat invloed hebben op je energie, stemming, concentratie en zelfs je hormonen.
        </p>

        <p>
          Je darmen doen dus veel meer dan alleen voedsel verteren.
        </p>

        <p>
          Juist daarom besteed ik, maar ook de vrouwen in mijn praktijk, dagelijks heel veel aandacht aan de darmgezondheid.
        </p>

        <p>
          Een goede darmgezondheid begint niet meteen bij het inzetten van supplementen, poedertjes of ingewikkelde protocollen. De grootste winst haal je echt bij het aanpassen van de basis.
        </p>

        <p>
          Dit zijn 5 simpele dingen die je dagelijks kan toepassen om je darmen te ondersteunen:
        </p>

        <h2>1. Kauw heel goed op je eten</h2>
        <p>
          Je vertering begint al in je mond. Als je grote happen doorslikt, moet je maag en darmstelsel extra hard werken om alles goed te kunnen verwerken. Goed kauwen helpt je voeding beter af te breken én kan klachten zoals een opgeblazen gevoel verminderen.
        </p>

        <h2>2. Eet niet achter je laptop of met Netflix aan</h2>
        <p>
          Wanneer je gehaast eet of afgeleid bent tijdens het eten, staat je lichaam vaak in de 'aan-stand'. Je vertering werkt het beste wanneer je lichaam zich veilig en ontspannen voelt.
        </p>
        <p>
          Je hoofd kan geen onderscheid maken tussen je Netflix serie en de realiteit. Denk je dat je je maaltijd goed kan verteren als je hoofd denkt dat jij midden in die spannende Netflix scene staat?
        </p>
        <p>
          Je zenuwstelsel is op dat moment bezig met prikkels verwerken, in plaats van met verteren. Als je lijf niet bewust "door heeft" dat er eten aankomt, worden er ook minder verteringsenzymen aangemaakt.
        </p>
        <p>
          Je maagzuurproductie komt minder goed op gang en je hele verteringsproces start eigenlijk al halfslachtig.
        </p>
        <p>
          Daardoor wordt je eten minder goed afgebroken en opgenomen, wat je bijvoorbeeld kunt merken in een opgeblazen buik of een zwaar gevoel na het eten.
        </p>
        <p>
          Je vertering werkt het beste wanneer je lichaam zich veilig en ontspannen voelt. In een ontspannen staat kan je lichaam enzymen aanmaken, je maagzuur goed laten werken en voedingsstoffen optimaal opnemen.
        </p>
        <p>
          Probeer ook echt een momentje te maken van het eten van je maaltijden.
        </p>

        <h2>3. Haal 3 keer diep adem voordat je begint met eten</h2>
        <p>
          Dit klinkt misschien een beetje suf, maar dit helpt je om je zenuwstelsel van stressmodus naar rustmodus te schakelen. En juist in die ruststand kan je lichaam optimaal verteren.
        </p>
        <p>
          <strong>Rest and digest!</strong>
        </p>
        <p>
          Ben je op kantoor en vind je dat niet prettig aan tafel waar iedereen bij is? Ga voor je pauze even naar het toilet en neem daar even je rust om een paar keer diep in en uit te ademen.
        </p>
        <p>
          Of lukt dit thuis niet met kinderen aan tafel? Je kunt bijvoorbeeld ook een rondje dankbaarheid doen. Iedereen deelt 1 ding waar ze vandaag dankbaar voor zijn. Op deze manier maken jullie er een ritueel van om even in het moment te zijn en te ontspannen voordat de maaltijd start.
        </p>

        <h2>4. Kies regelmatig voor een warm ontbijt</h2>
        <p>
          Denk aan havermout of een warme scramble. Een warm ontbijt is makkelijker te verteren voor je spijsvertering en zorgt ervoor dat je lijf minder hard hoeft te werken om je maaltijd te verwerken.
        </p>
        <p>
          Kan je wel wat inspiratie gebruiken voor darmvriendelijke ontbijtjes? <Link to="/recepten">Check hier mijn recepten.</Link> In{' '}
          <Link to="/webshop/nourish-your-body">het e-book met 50+ hormoonproof recepten</Link> vind je bovendien darmvriendelijke maaltijden voor elk moment van de dag.
        </p>


        <h2>5. Beweeg elke dag minimaal 20 minuten</h2>
        <p>
          Beweging stimuleert de natuurlijke beweging van je darmen en helpt je vertering. Een korte wandeling na het eten kan soms al een wereld van verschil maken bij bijvoorbeeld een opgeblazen buik.
        </p>

        <p>
          Je kunt de beste supplementen slikken, maar als je elke maaltijd gehaast achter je bureau eet en niet goed kauwt, krijgt je vertering nog steeds niet de omstandigheden die ze nodig heeft.
        </p>

        <p>
          Merk je dat je toch nog last blijft houden van opgeblazen buiken en darmklachten, ondanks deze tips? Dan is het slim om verder te onderzoeken wat er speelt!
        </p>

        <p>
          In het 1:1 darmtraject is dat precies wat we gaan doen. Met gekwalificeerd lab onderzoek onderzoeken we waar de oorzaak en triggers liggen van jouw maag- en darmklachten.
        </p>

        <p>
          <em>Ps. We doen dit in ongeveer 6 maanden. Het is geen quick fix, maar wel iets waar je jarenlang blij over zal zijn!</em>
        </p>

        <p>
          <Link to="/darmtraject">Lees hier meer over het 1:1 darmtraject.</Link>
        </p>

        <p>
          Succes,<br />
          Liefs Danique
        </p>
      </>
  }
};

const BlogPost: React.FC = () => {
  const {
    slug
  } = useParams<{
    slug: string;
  }>();
  const post = BLOG_POSTS.find(p => p.slug === slug);
  const content = slug ? BLOG_CONTENT[slug] : null;
  if (!post || !content) {
    return <Navigate to="/blog" replace />;
  }

  // Get related posts (excluding current)
  const relatedPosts = BLOG_POSTS.filter(p => p.slug !== slug).slice(0, 2);

  return <div className="min-h-screen">
      {/* Metadata en het Article-schema staan in
          src/routes/_layout/blog/$slug.tsx, zodat ze in de server-response
          staan in plaats van pas na hydratie. */}
      {/* Content */}
      <Section className="pt-8 pb-8">
        <div className="max-w-4xl mx-auto">
          {/* Back Link */}
          <FadeIn>
            <Link to="/blog" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6 text-sm">
              <ArrowLeft className="w-4 h-4" />
              <span>Terug naar blog</span>
            </Link>
          </FadeIn>

          {/* Title */}
          <FadeIn delay={0.1}>
            <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl text-foreground mb-6 leading-tight">
              {post.title}
            </h1>
          </FadeIn>

          {/* Meta */}
          <m.div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm mb-8 pb-8 border-b border-border/50" initial={{
          opacity: 0,
          y: 10
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.4,
          delay: 0.2
        }}>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              {post.date}
            </span>
            {post.updated && <span>Laatst bijgewerkt: {post.updated}</span>}
            <button className="flex items-center gap-1.5 hover:text-primary transition-colors ml-auto" onClick={() => navigator.share?.({
            title: post.title,
            url: window.location.href
          })}>
              <Share2 className="w-4 h-4" />
              Delen
            </button>
          </m.div>

          {/* Featured Image Card */}
          <m.div className="rounded-2xl overflow-hidden mb-12 border border-border/30" initial={{
          opacity: 0,
          y: 20
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.5,
          delay: 0.3
        }}>
            <div className="relative aspect-[16/9]">
              <img src={post.image} alt={post.imageAlt ?? post.title} width={post.imageWidth} height={post.imageHeight} className={`w-full h-full object-cover ${post.imageDetailPosition ?? 'object-center'}`} loading={post.imageAlt ? "eager" : "lazy"} fetchPriority={post.imageAlt ? "high" : undefined} decoding="async" />
            </div>
          </m.div>
        </div>
      </Section>

      {/* Article Content */}
      <Section className="py-12 md:py-16">
        <m.article className="max-w-3xl mx-auto prose prose-lg prose-headings:font-serif prose-headings:text-foreground prose-p:text-muted-foreground prose-li:text-muted-foreground prose-a:text-primary prose-strong:text-foreground" initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.5,
        delay: 0.3
      }}>
          {content.content}
        </m.article>
      </Section>

      {/* Related Posts */}
      <Section className="bg-muted/30 py-12 md:py-16">
        <div className="max-w-4xl mx-auto">
          <FadeIn>
            <h2 className="font-serif text-xl md:text-2xl text-foreground mb-6">
              Meer artikelen
            </h2>
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {relatedPosts.map((relatedPost, index) => <m.article key={relatedPost.id} initial={{
            opacity: 0,
            y: 20
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            duration: 0.5,
            delay: 0.1 * index
          }} className="group">
                <Link to={`/blog/${relatedPost.slug}`} className="flex gap-4 items-center">
                  <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0">
                    <m.img loading="lazy" decoding="async" src={relatedPost.image} alt={relatedPost.title} className="w-full h-full object-cover" whileHover={{
                  scale: 1.05
                }} transition={{
                  duration: 0.6
                }} />
                  </div>
                  <div>
                    <h3 className="font-serif text-base text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {relatedPost.title}
                    </h3>
                    
                  </div>
                </Link>
              </m.article>)}
          </div>
        </div>
      </Section>
    </div>;
};
export default BlogPost;