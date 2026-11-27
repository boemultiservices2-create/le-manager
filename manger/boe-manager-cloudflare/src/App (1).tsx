'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Star,
  CheckCircle2,
  X,
  Upload,
  Video,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  LogOut,
  Lock,
  User,
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  Building2,
  Filter,
  Globe,
  Database,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  Smartphone,
  ChevronRight,
  Sparkles,
  FileText,
  Layers,
  Car,
  Fuel,
  Gauge,
  Settings2,
  Users,
} from 'lucide-react';

// ============================================================================
// CONSTANTES MÉTIER BOÉ MULTI-SERVICES (POINTE-NOIRE, CONGO) — IMMO & AUTO
// ============================================================================
const QUARTIERS_POINTE_NOIRE = [
  'Centre-ville',
  'Loandjili',
  'Lumumba',
  'Mongo-Mpoukou',
  'Mpaka',
  'Mvou-Mvou',
  'Ngoyo',
  'Tié-Tié',
  'Autre',
];

const PROPERTY_TYPES = [
  'Appartement',
  'Maison',
  'Villa',
  'Studio',
  'Terrain',
  'Local commercial',
  'Autre',
];

const VEHICLE_TYPES = [
  'Berline',
  'SUV / 4x4',
  'Citadine',
  'Pick-up',
  'Minibus / Van',
  'Utilitaire',
  'Autre',
];

const TRANSMISSION_TYPES = ['Automatique', 'Manuelle'];
const FUEL_TYPES = ['Essence', 'Diesel', 'Hybride', 'Électrique'];
const CHAUFFEUR_OPTIONS = ['Véhicule simple', 'Véhicule avec chauffeur'];

const AVAILABILITY_STATUSES = ['Disponible', 'Réservé', 'Vendu', 'Indisponible'];
const PUBLICATION_STATUSES = ['Publié', 'Brouillon', 'Dépublié'];

const ALL_AMENITIES = [
  'Climatisation',
  'Eau courante',
  'Électricité',
  'Groupe électrogène',
  'Forage',
  'Parking',
  'Garage',
  'Gardiennage',
  'Résidence sécurisée',
  'Clôture',
  'Terrasse',
  'Balcon',
  'Jardin',
  'Piscine',
  'Cuisine équipée',
  'Meublé',
  'Wi-Fi',
  'Chauffe-eau',
  'Véhicule avec chauffeur',
  'Véhicule simple',
];

const ALL_AUTO_EQUIPMENTS = [
  'Climatisation',
  'Boîte automatique',
  'Transmission 4x4',
  'GPS / Navigation',
  'Bluetooth / CarPlay',
  'Caméra de recul',
  'Radars de stationnement',
  'Sièges en cuir',
  'Régulateur de vitesse',
  'Assurance tous risques incluse',
  'Entretien inclus',
  'Vitres teintées',
  'Véhicule avec chauffeur',
  'Véhicule simple',
];

// Aucune annonce codée en dur : le catalogue dépend exclusivement de la base de données
const INITIAL_EMPTY_PROPERTIES: any[] = [];

// ============================================================================
// CONFIGURATION SUPABASE (LECTURE SÉCURISÉE DES VARIABLES D'ENVIRONNEMENT)
// ============================================================================
// Valeurs de secours : l'URL et la clé "publishable" sont publiques par conception
// (la sécurité repose sur les règles RLS de Supabase). Elles garantissent que le manager
// et le site public parlent TOUJOURS à la même base, même si les variables Cloudflare manquent.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://tyucydvnfvasmyzckowq.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_A93kHgte_vu1gBaWeN-QcA_2gkueTd6';
const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabaseRest = {
  async signIn(email: string, password: string) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error_description || data.msg || 'Identifiants incorrects.');
    }
    return data;
  },

  async fetchProperties(accessToken: string) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/properties?select=*&order=created_at.desc`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) throw new Error('Impossible de charger les annonces depuis Supabase.');
    return res.json();
  },

  async upsertProperty(payload: any, accessToken: string, isUpdate: boolean) {
    const url = isUpdate
      ? `${SUPABASE_URL}/rest/v1/properties?id=eq.${encodeURIComponent(payload.id)}`
      : `${SUPABASE_URL}/rest/v1/properties`;
    const res = await fetch(url, {
      method: isUpdate ? 'PATCH' : 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de l'enregistrement dans Supabase.");
    }
    return res.json();
  },

  async deleteProperty(id: string, accessToken: string) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/properties?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!res.ok) throw new Error('Erreur lors de la suppression.');
  },

  async uploadMedia(file: File, accessToken: string) {
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/property-media/${safeName}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': file.type || 'application/octet-stream',
      },
      body: file,
    });
    if (!res.ok) {
      throw new Error("Échec de l'envoi du fichier vers Supabase Storage.");
    }
    return `${SUPABASE_URL}/storage/v1/object/public/property-media/${safeName}`;
  },
};

// ============================================================================
// SCRIPT SQL SUPABASE À COPIER-COLLER (IMMOBILIER & AUTOMOBILE)
// ============================================================================
const SUPABASE_SETUP_SQL = `-- 1. TABLE PRINCIPALE DES ANNONCES (IMMOBILIER & AUTO — COMMUNE AU MANAGER ET AU SITE PUBLIC)
CREATE TABLE IF NOT EXISTS public.properties (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'immobilier' CHECK (category IN ('immobilier', 'auto')),
  reference TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('Louer', 'Acheter')),
  property_type TEXT NOT NULL,
  rental_frequency TEXT DEFAULT '',
  neighborhood TEXT NOT NULL,
  address TEXT DEFAULT '',
  location TEXT NOT NULL,
  price BIGINT,
  price_unit TEXT DEFAULT '',
  price_daily BIGINT,
  price_weekly BIGINT,
  price_monthly BIGINT,
  sale_price BIGINT,
  negotiable TEXT DEFAULT 'fixe',
  price_comment TEXT DEFAULT '',
  bedrooms INTEGER DEFAULT 0,
  bathrooms INTEGER DEFAULT 0,
  living_rooms INTEGER DEFAULT 0,
  kitchens INTEGER DEFAULT 0,
  parking_spaces INTEGER DEFAULT 0,
  area NUMERIC,
  floors INTEGER DEFAULT 1,
  apartment_floor INTEGER,
  vehicle_brand TEXT DEFAULT '',
  vehicle_model TEXT DEFAULT '',
  vehicle_year INTEGER,
  transmission TEXT DEFAULT '',
  fuel_type TEXT DEFAULT '',
  seats INTEGER DEFAULT 5,
  mileage INTEGER,
  chauffeur_option TEXT DEFAULT 'Véhicule simple',
  status TEXT NOT NULL DEFAULT 'Disponible',
  publication_status TEXT NOT NULL DEFAULT 'Brouillon',
  published BOOLEAN DEFAULT FALSE,
  featured BOOLEAN DEFAULT FALSE,
  description TEXT DEFAULT '',
  amenities JSONB DEFAULT '[]'::jsonb,
  media JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. SÉCURITÉ ROW LEVEL SECURITY (RLS)
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

-- Lecture publique UNIQUEMENT pour les annonces publiées
CREATE POLICY "Lecture publique des annonces publiees"
  ON public.properties FOR SELECT
  USING (publication_status = 'Publié' AND published = true);

-- Accès complet réservé aux administrateurs authentifiés dans l'espace Manager
CREATE POLICY "Gestion complete par les administrateurs connectes"
  ON public.properties FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 3. BUCKET DE STOCKAGE POUR PHOTOS ET VIDÉOS (MAX 30 MO)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('property-media', 'property-media', true, 31457280)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Lecture publique des medias"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'property-media');

CREATE POLICY "Upload media reserve aux administrateurs"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'property-media');

CREATE POLICY "Suppression media reserve aux administrateurs"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'property-media');`;

// ============================================================================
// COMPOSANT LOGO OFFICIEL BOÉ MULTI-SERVICES (IDENTIQUE AU SITE PUBLIC)
// ============================================================================
function BoeLogo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={40}
        height={40}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <circle cx="60" cy="60" r="58" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
        <path
          d="M20 52L60 22L100 52"
          stroke="#0056A3"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M35 40V27H43V34" fill="#0056A3" />
        <path
          d="M30 47V84H92"
          stroke="#0056A3"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M58 44V33L86 22V44"
          stroke="#D61F26"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M28 65L16 71L50 96L60 88V79"
          stroke="#D61F26"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="61"
          y="74"
          textAnchor="middle"
          fill="#D61F26"
          fontFamily="Manrope, sans-serif"
          fontWeight="700"
          fontSize="31"
          letterSpacing="1"
        >
          BOÉ
        </text>
      </svg>
      <div className="leading-tight">
        <div className="flex items-baseline gap-1.5">
          <span
            className={`font-bold text-lg tracking-tight ${
              light ? 'text-white' : 'text-[#D61F26]'
            }`}
          >
            BOÉ
          </span>
          <span
            className={`font-bold text-sm tracking-tight ${
              light ? 'text-blue-200' : 'text-[#0056A3]'
            }`}
          >
            MANAGER
          </span>
        </div>
        <p
          className={`text-[11px] font-semibold tracking-wide ${
            light ? 'text-blue-100' : 'text-slate-500'
          }`}
        >
          Multi-Services · Admin
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// CONVERSION ENTRE FORMAT CAMELCASE (SITE PUBLIC) ET SNAKE_CASE (SUPABASE)
// ============================================================================
function toSupabaseRow(prop: any) {
  return {
    id: prop.id,
    category: prop.category || 'immobilier',
    reference: prop.reference,
    title: prop.title,
    transaction_type: prop.transactionType,
    property_type: prop.propertyType,
    rental_frequency: prop.rentalFrequency || '',
    neighborhood: prop.neighborhood,
    address: prop.address || '',
    location: prop.location,
    price: prop.price ?? null,
    price_unit: prop.priceUnit || '',
    price_daily: prop.priceDaily ?? null,
    price_weekly: prop.priceWeekly ?? null,
    price_monthly: prop.priceMonthly ?? null,
    sale_price: prop.salePrice ?? null,
    negotiable: prop.negotiable || 'fixe',
    price_comment: prop.priceComment || '',
    bedrooms: Number(prop.bedrooms || 0),
    bathrooms: Number(prop.bathrooms || 0),
    living_rooms: Number(prop.livingRooms || 0),
    kitchens: Number(prop.kitchens || 0),
    parking_spaces: Number(prop.parkingSpaces || 0),
    area: prop.area ? Number(prop.area) : null,
    floors: Number(prop.floors || 1),
    apartment_floor:
      prop.apartmentFloor !== '' && prop.apartmentFloor !== null
        ? Number(prop.apartmentFloor)
        : null,
    vehicle_brand: prop.vehicleBrand || '',
    vehicle_model: prop.vehicleModel || '',
    vehicle_year: prop.vehicleYear ? Number(prop.vehicleYear) : null,
    transmission: prop.transmission || '',
    fuel_type: prop.fuelType || '',
    seats: prop.seats ? Number(prop.seats) : 5,
    mileage: prop.mileage !== '' && prop.mileage !== null ? Number(prop.mileage) : null,
    chauffeur_option: prop.chauffeurOption || 'Véhicule simple',
    status: prop.status,
    publication_status: prop.publicationStatus,
    published: prop.publicationStatus === 'Publié',
    featured: Boolean(prop.featured),
    description: prop.description || '',
    amenities: prop.amenities || [],
    media: prop.media || [],
  };
}

function fromSupabaseRow(row: any) {
  return {
    id: row.id,
    category: row.category || 'immobilier',
    reference: row.reference,
    title: row.title,
    transactionType: row.transaction_type,
    propertyType: row.property_type,
    rentalFrequency: row.rental_frequency || '',
    neighborhood: row.neighborhood,
    address: row.address || '',
    location: row.location,
    price: row.price,
    priceUnit: row.price_unit || '',
    priceDaily: row.price_daily,
    priceWeekly: row.price_weekly,
    priceMonthly: row.price_monthly,
    salePrice: row.sale_price,
    negotiable: row.negotiable || 'fixe',
    priceComment: row.price_comment || '',
    bedrooms: row.bedrooms ?? 0,
    bathrooms: row.bathrooms ?? 0,
    livingRooms: row.living_rooms ?? 0,
    kitchens: row.kitchens ?? 0,
    parkingSpaces: row.parking_spaces ?? 0,
    area: row.area ?? '',
    floors: row.floors ?? 1,
    apartmentFloor: row.apartment_floor ?? '',
    vehicleBrand: row.vehicle_brand || '',
    vehicleModel: row.vehicle_model || '',
    vehicleYear: row.vehicle_year ?? '',
    transmission: row.transmission || '',
    fuelType: row.fuel_type || '',
    seats: row.seats ?? 5,
    mileage: row.mileage ?? '',
    chauffeurOption: row.chauffeur_option || 'Véhicule simple',
    status: row.status || 'Disponible',
    publicationStatus: row.publication_status || 'Brouillon',
    published: row.publication_status === 'Publié',
    featured: Boolean(row.featured),
    createdAt: row.created_at ? row.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
    description: row.description || '',
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    media: Array.isArray(row.media) ? row.media : [],
  };
}

// ============================================================================
// APPLICATION PRINCIPALE : ESPACE MANAGER BOÉ MULTI-SERVICES (/gestion-privee)
// ============================================================================
export default function BoeManagerApp() {
  // Chargement de la police Manrope (identique au site public)
  useEffect(() => {
    const linkId = 'boe-manrope-font';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // --------------------------------------------------------------------------
  // 1. AUTHENTIFICATION & PROTECTION DES ROUTES PRIVÉES (/gestion-privee)
  // --------------------------------------------------------------------------
  const [authSession, setAuthSession] = useState<{
    email: string;
    token: string;
    mode: 'supabase' | 'local-sync';
  } | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Restauration de session administrateur si existante
  useEffect(() => {
    try {
      const savedSession = sessionStorage.getItem('boe_admin_session_v1');
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        // Une ancienne session "local" ne doit jamais survivre : elle n'écrit pas dans Supabase.
        if (parsed?.mode === 'supabase' || !IS_SUPABASE_CONFIGURED) {
          setAuthSession(parsed);
        } else {
          sessionStorage.removeItem('boe_admin_session_v1');
        }
      }
    } catch {}
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Veuillez saisir votre identifiant administrateur et votre mot de passe.');
      return;
    }

    setLoginLoading(true);
    try {
      if (IS_SUPABASE_CONFIGURED) {
        // Authentification réelle via Supabase Auth
        const normalizedEmail = loginEmail.includes('@')
          ? loginEmail.trim()
          : `${loginEmail.trim()}@boemultiservices.cg`;
        const data = await supabaseRest.signIn(normalizedEmail, loginPassword);
        const session = {
          email: data.user?.email || normalizedEmail,
          token: data.access_token,
          mode: 'supabase' as const,
        };
        setAuthSession(session);
        sessionStorage.setItem('boe_admin_session_v1', JSON.stringify(session));
        showToast('Connexion sécurisée Supabase réussie.');
      } else {
        // Mode prévisualisation synchronisé en attendant la création du projet Supabase
        if (loginPassword.length < 4) {
          throw new Error('Le mot de passe doit contenir au moins 4 caractères.');
        }
        const session = {
          email: loginEmail.trim(),
          token: 'local-preview-token',
          mode: 'local-sync' as const,
        };
        setAuthSession(session);
        sessionStorage.setItem('boe_admin_session_v1', JSON.stringify(session));
        showToast('Bienvenue dans l’espace Manager BOÉ MULTI-SERVICES.');
      }
      setActiveTab('immo-list');
    } catch (err: any) {
      setLoginError(err.message || 'Échec de l’authentification administrateur.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthSession(null);
    sessionStorage.removeItem('boe_admin_session_v1');
  };

  // --------------------------------------------------------------------------
  // 2. ÉTAT DES ANNONCES (IMMOBILIER & AUTO) + SYNCHRONISATION COMMUNE
  // --------------------------------------------------------------------------
  const [properties, setProperties] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('boe_properties_v4');
      return saved ? JSON.parse(saved) : INITIAL_EMPTY_PROPERTIES;
    } catch {
      return INITIAL_EMPTY_PROPERTIES;
    }
  });
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Synchronisation avec Supabase ou stockage partagé
  const loadProperties = async (token?: string) => {
    setLoadingProperties(true);
    try {
      if (IS_SUPABASE_CONFIGURED && token) {
        const rows = await supabaseRest.fetchProperties(token);
        const mapped = rows.map(fromSupabaseRow);
        setProperties(mapped);
        try {
          localStorage.setItem('boe_properties_v4', JSON.stringify(mapped));
        } catch {}
      } else {
        const saved = localStorage.getItem('boe_properties_v4');
        setProperties(saved ? JSON.parse(saved) : INITIAL_EMPTY_PROPERTIES);
      }
    } catch (err: any) {
      showToast(err.message || 'Erreur de chargement des annonces.');
    } finally {
      setLoadingProperties(false);
    }
  };

  useEffect(() => {
    if (authSession) {
      loadProperties(authSession.mode === 'supabase' ? authSession.token : undefined);
    }
  }, [authSession]);

  const persistLocalProperties = (nextList: any[]) => {
    setProperties(nextList);
    try {
      localStorage.setItem('boe_properties_v4', JSON.stringify(nextList));
    } catch {}
  };

  // --------------------------------------------------------------------------
  // 3. NAVIGATION ENTRE LES PAGES SPÉCIALES (IMMOBILIER / AUTO / FORMULAIRE)
  // --------------------------------------------------------------------------
  const [activeTab, setActiveTab] = useState<'immo-list' | 'auto-list' | 'form'>('immo-list');
  const [formOriginTab, setFormOriginTab] = useState<'immo-list' | 'auto-list'>('immo-list');
  const currentSectionCategory: 'immobilier' | 'auto' =
    activeTab === 'auto-list' ? 'auto' : 'immobilier';

  // Filtres et recherche (page spéciale active)
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTransaction, setFilterTransaction] = useState('Tous');
  const [filterPropertyType, setFilterPropertyType] = useState('Tous');
  const [filterAvailability, setFilterAvailability] = useState('Tous');
  const [filterPublication, setFilterPublication] = useState('Tous');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const sectionProperties = useMemo(() => {
    const targetCat = activeTab === 'auto-list' ? 'auto' : 'immobilier';
    return properties.filter((p) => (p.category || 'immobilier') === targetCat);
  }, [properties, activeTab]);

  const stats = useMemo(() => {
    const immoCount = properties.filter((p) => (p.category || 'immobilier') === 'immobilier').length;
    const autoCount = properties.filter((p) => p.category === 'auto').length;
    const total = sectionProperties.length;
    const published = sectionProperties.filter((p) => p.publicationStatus === 'Publié').length;
    const drafts = sectionProperties.filter((p) => p.publicationStatus === 'Brouillon').length;
    const unpublished = sectionProperties.filter((p) => p.publicationStatus === 'Dépublié').length;
    const available = sectionProperties.filter((p) => p.status === 'Disponible').length;
    const forRent = sectionProperties.filter((p) => p.transactionType === 'Louer').length;
    const forSale = sectionProperties.filter((p) => p.transactionType === 'Acheter').length;
    return {
      immoCount,
      autoCount,
      total,
      published,
      drafts,
      unpublished,
      available,
      forRent,
      forSale,
    };
  }, [properties, sectionProperties]);

  const filteredProperties = useMemo(() => {
    return sectionProperties.filter((prop) => {
      if (filterTransaction !== 'Tous' && prop.transactionType !== filterTransaction) {
        return false;
      }
      if (filterPropertyType !== 'Tous' && prop.propertyType !== filterPropertyType) {
        return false;
      }
      if (filterAvailability !== 'Tous' && prop.status !== filterAvailability) {
        return false;
      }
      if (filterPublication !== 'Tous' && prop.publicationStatus !== filterPublication) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          String(prop.title || '').toLowerCase().includes(q) ||
          String(prop.neighborhood || '').toLowerCase().includes(q) ||
          String(prop.location || '').toLowerCase().includes(q) ||
          String(prop.reference || '').toLowerCase().includes(q) ||
          String(prop.vehicleBrand || '').toLowerCase().includes(q) ||
          String(prop.vehicleModel || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    sectionProperties,
    filterTransaction,
    filterPropertyType,
    filterAvailability,
    filterPublication,
    searchQuery,
  ]);

  // --------------------------------------------------------------------------
  // 4. FORMULAIRE AJOUTER / MODIFIER UN BIEN OU VÉHICULE
  // --------------------------------------------------------------------------
  const generateNextReference = (category: 'immobilier' | 'auto') => {
    const prefix = category === 'auto' ? 'BOE-AUTO-' : 'BOE-PNR-';
    const existingNums = properties
      .filter((p) => String(p.reference || '').startsWith(prefix))
      .map((p) => parseInt(String(p.reference).replace(prefix, ''), 10))
      .filter((n) => !Number.isNaN(n));
    const nextNum = (existingNums.length ? Math.max(...existingNums) : 0) + 1;
    return `${prefix}${String(nextNum).padStart(3, '0')}`;
  };

  const emptyFormState = (category: 'immobilier' | 'auto' = 'immobilier'): any => ({
    id: '',
    category,
    reference: generateNextReference(category),
    title: '',
    transactionType: 'Louer',
    propertyType: category === 'auto' ? 'SUV / 4x4' : 'Appartement',
    rentalFrequency: 'mensuelle',
    neighborhood: '',
    address: '',
    priceDaily: '',
    priceWeekly: '',
    priceMonthly: '',
    salePrice: '',
    negotiable: 'fixe',
    priceComment: '',
    bedrooms: 2,
    bathrooms: 2,
    livingRooms: 1,
    kitchens: 1,
    parkingSpaces: 1,
    area: '',
    floors: 1,
    apartmentFloor: '',
    vehicleBrand: '',
    vehicleModel: '',
    vehicleYear: '',
    transmission: 'Automatique',
    fuelType: 'Essence',
    seats: 5,
    mileage: '',
    chauffeurOption: 'Véhicule simple',
    status: 'Disponible',
    publicationStatus: 'Publié',
    featured: false,
    amenities: [] as string[],
    media: [] as any[],
    externalVideoUrl: '',
  });

  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>(() => emptyFormState('immobilier'));
  const [formError, setFormError] = useState('');
  const [savingForm, setSavingForm] = useState(false);

  // États médias (photos & vidéos)
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  // Modales confirmation suppression & aperçu public
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<any | null>(null);
  const [previewPublicModal, setPreviewPublicModal] = useState<any | null>(null);

  const openCreateForm = (category: 'immobilier' | 'auto') => {
    setFormOriginTab(category === 'auto' ? 'auto-list' : 'immo-list');
    setEditingPropertyId(null);
    setFormError('');
    setFormData(emptyFormState(category));
    setActiveTab('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = (prop: any) => {
    const cat: 'immobilier' | 'auto' = prop.category === 'auto' ? 'auto' : 'immobilier';
    setFormOriginTab(cat === 'auto' ? 'auto-list' : 'immo-list');
    setEditingPropertyId(prop.id);
    setFormError('');
    setFormData({
      ...emptyFormState(cat),
      ...prop,
      category: cat,
      priceDaily: prop.priceDaily ?? '',
      priceWeekly: prop.priceWeekly ?? '',
      priceMonthly: prop.priceMonthly ?? '',
      salePrice: prop.salePrice ?? '',
      area: prop.area ?? '',
      apartmentFloor: prop.apartmentFloor ?? '',
      vehicleYear: prop.vehicleYear ?? '',
      seats: prop.seats ?? 5,
      mileage: prop.mileage ?? '',
      amenities: Array.isArray(prop.amenities) ? prop.amenities : [],
      media: Array.isArray(prop.media) ? prop.media : [],
      externalVideoUrl: '',
    });
    setActiveTab('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
      reader.readAsDataURL(file);
    });

  const handlePhotoFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setFormError('');
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;

    setUploadProgress(15);
    try {
      const added: any[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        let url = '';
        if (IS_SUPABASE_CONFIGURED && authSession?.mode === 'supabase') {
          url = await supabaseRest.uploadMedia(file, authSession.token);
        } else {
          url = await readFileAsDataUrl(file);
        }
        added.push({
          id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'image',
          isCover: false,
          url,
        });
        setUploadProgress(15 + Math.round(((i + 1) / files.length) * 80));
      }

      setFormData((prev: any) => {
        const nextMedia = [...prev.media, ...added];
        const hasCover = nextMedia.some((m: any) => m.isCover && m.type === 'image');
        if (!hasCover) {
          const firstImgIdx = nextMedia.findIndex((m: any) => m.type === 'image');
          if (firstImgIdx >= 0) {
            nextMedia[firstImgIdx] = { ...nextMedia[firstImgIdx], isCover: true };
          }
        }
        return { ...prev, media: nextMedia };
      });
      setUploadProgress(100);
      setTimeout(() => setUploadProgress(null), 500);
    } catch (err: any) {
      setUploadProgress(null);
      setFormError(err.message || "Erreur lors de l'importation des photos.");
    }
  };

  const handleVideoFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setFormError('');
    const currentVideos = formData.media.filter((m: any) => m.type === 'video');
    if (currentVideos.length >= 2) {
      setFormError('Maximum 2 vidéos autorisées par annonce.');
      return;
    }

    const file = fileList[0];
    const maxBytes = 30 * 1024 * 1024;
    if (file.size > maxBytes) {
      setFormError('La taille maximale recommandée est de 30 Mo par vidéo.');
      return;
    }

    setUploadProgress(20);
    try {
      let url = '';
      if (IS_SUPABASE_CONFIGURED && authSession?.mode === 'supabase') {
        url = await supabaseRest.uploadMedia(file, authSession.token);
      } else {
        url = await readFileAsDataUrl(file);
      }
      setUploadProgress(90);
      setFormData((prev: any) => ({
        ...prev,
        media: [
          ...prev.media,
          {
            id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'video',
            isCover: false,
            url,
          },
        ],
      }));
      setUploadProgress(100);
      setTimeout(() => setUploadProgress(null), 500);
    } catch (err: any) {
      setUploadProgress(null);
      setFormError(err.message || "Erreur lors de l'importation de la vidéo.");
    }
  };

  const handleAddExternalVideo = () => {
    const cleanUrl = String(formData.externalVideoUrl || '').trim();
    if (!cleanUrl) return;
    const currentVideos = formData.media.filter((m: any) => m.type === 'video');
    if (currentVideos.length >= 2) {
      setFormError('Maximum 2 vidéos autorisées par annonce.');
      return;
    }
    setFormData((prev: any) => ({
      ...prev,
      externalVideoUrl: '',
      media: [
        ...prev.media,
        {
          id: `vid-ext-${Date.now()}`,
          type: 'video',
          isCover: false,
          url: cleanUrl,
        },
      ],
    }));
  };

  const handleRemoveMedia = (mediaId: string) => {
    setFormData((prev: any) => {
      const filtered = prev.media.filter((m: any) => m.id !== mediaId);
      const hasCover = filtered.some((m: any) => m.isCover && m.type === 'image');
      if (!hasCover) {
        const firstImg = filtered.findIndex((m: any) => m.type === 'image');
        if (firstImg >= 0) filtered[firstImg] = { ...filtered[firstImg], isCover: true };
      }
      return { ...prev, media: filtered };
    });
  };

  const handleSetCoverPhoto = (mediaId: string) => {
    setFormData((prev: any) => ({
      ...prev,
      media: prev.media.map((m: any) => ({
        ...m,
        isCover: m.id === mediaId && m.type === 'image',
      })),
    }));
  };

  const handleMoveMedia = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= formData.media.length) return;
    setFormData((prev: any) => {
      const next = [...prev.media];
      const temp = next[index];
      next[index] = next[targetIdx];
      next[targetIdx] = temp;
      return { ...prev, media: next };
    });
  };

  const toggleAmenity = (amenity: string) => {
    setFormData((prev: any) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a: string) => a !== amenity)
          : [...prev.amenities, amenity],
      };
    });
  };

  const computeMainPriceAndUnit = () => {
    if (formData.negotiable === 'non_communique') {
      return { price: null, priceUnit: '' };
    }
    if (formData.transactionType === 'Acheter') {
      const val = formData.salePrice !== '' ? Number(formData.salePrice) : null;
      return { price: val, priceUnit: '' };
    }
    if (formData.priceMonthly !== '') {
      return { price: Number(formData.priceMonthly), priceUnit: '/ mois' };
    }
    if (formData.priceWeekly !== '') {
      return { price: Number(formData.priceWeekly), priceUnit: '/ semaine' };
    }
    if (formData.priceDaily !== '') {
      return { price: Number(formData.priceDaily), priceUnit: '/ jour' };
    }
    return { price: null, priceUnit: '' };
  };

  const handleSaveProperty = async (targetPubStatus: 'Publié' | 'Brouillon') => {
    setFormError('');
    if (!String(formData.title || '').trim()) {
      setFormError('Veuillez renseigner le titre de l’annonce.');
      return;
    }
    if (!String(formData.neighborhood || '').trim()) {
      setFormError('Veuillez indiquer la zone de mise à disposition au Congo.');
      return;
    }

    setSavingForm(true);
    try {
      const { price, priceUnit } = computeMainPriceAndUnit();
      const rentalFrequency =
        formData.transactionType === 'Louer'
          ? formData.priceDaily !== ''
            ? 'journalière'
            : formData.priceWeekly !== ''
            ? 'hebdomadaire'
            : 'mensuelle'
          : '';

      const locationText = formData.address
        ? `${formData.neighborhood}, ${formData.address}`
        : formData.neighborhood;

      const record = {
        id: editingPropertyId || `prop-${Date.now()}`,
        category: formData.category || 'immobilier',
        reference: formData.reference,
        title: String(formData.title).trim(),
        transactionType: formData.transactionType,
        propertyType: formData.propertyType,
        rentalFrequency,
        neighborhood: String(formData.neighborhood).trim(),
        address: String(formData.address || '').trim(),
        location: locationText,
        price,
        priceUnit,
        priceDaily: formData.priceDaily !== '' ? Number(formData.priceDaily) : null,
        priceWeekly: formData.priceWeekly !== '' ? Number(formData.priceWeekly) : null,
        priceMonthly: formData.priceMonthly !== '' ? Number(formData.priceMonthly) : null,
        salePrice: formData.salePrice !== '' ? Number(formData.salePrice) : null,
        negotiable: formData.negotiable,
        priceComment: String(formData.priceComment || '').trim(),
        bedrooms: Number(formData.bedrooms || 0),
        bathrooms: Number(formData.bathrooms || 0),
        livingRooms: Number(formData.livingRooms || 0),
        kitchens: Number(formData.kitchens || 0),
        parkingSpaces: Number(formData.parkingSpaces || 0),
        area: formData.area !== '' ? Number(formData.area) : null,
        floors: Number(formData.floors || 1),
        apartmentFloor: formData.apartmentFloor !== '' ? Number(formData.apartmentFloor) : null,
        vehicleBrand: String(formData.vehicleBrand || '').trim(),
        vehicleModel: String(formData.vehicleModel || '').trim(),
        vehicleYear: formData.vehicleYear !== '' ? Number(formData.vehicleYear) : null,
        transmission: formData.transmission || '',
        fuelType: formData.fuelType || '',
        seats: formData.seats !== '' ? Number(formData.seats) : 5,
        mileage: formData.mileage !== '' ? Number(formData.mileage) : null,
        chauffeurOption: formData.chauffeurOption || 'Véhicule simple',
        status: formData.status,
        publicationStatus: targetPubStatus,
        published: targetPubStatus === 'Publié',
        featured: Boolean(formData.featured),
        createdAt: new Date().toISOString().slice(0, 10),
        amenities: formData.amenities || [],
        media: formData.media || [],
      };

      if (IS_SUPABASE_CONFIGURED && authSession?.mode === 'supabase') {
        await supabaseRest.upsertProperty(
          toSupabaseRow(record),
          authSession.token,
          Boolean(editingPropertyId)
        );
        await loadProperties(authSession.token);
      } else {
        const exists = properties.some((p) => p.id === record.id);
        const nextList = exists
          ? properties.map((p) => (p.id === record.id ? record : p))
          : [record, ...properties];
        persistLocalProperties(nextList);
      }

      showToast(
        targetPubStatus === 'Publié'
          ? 'Annonce enregistrée et publiée sur le site public.'
          : 'Annonce enregistrée en brouillon.'
      );
      setActiveTab(formOriginTab);
    } catch (err: any) {
      setFormError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSavingForm(false);
    }
  };

  const handleQuickStatusChange = async (prop: any, newStatus: string) => {
    const updated = { ...prop, status: newStatus };
    if (IS_SUPABASE_CONFIGURED && authSession?.mode === 'supabase') {
      await supabaseRest.upsertProperty(toSupabaseRow(updated), authSession.token, true);
      await loadProperties(authSession.token);
    } else {
      persistLocalProperties(properties.map((p) => (p.id === prop.id ? updated : p)));
    }
    showToast(`Disponibilité mise à jour : ${newStatus}`);
  };

  const handleTogglePublication = async (prop: any) => {
    const nextPub = prop.publicationStatus === 'Publié' ? 'Dépublié' : 'Publié';
    const updated = { ...prop, publicationStatus: nextPub, published: nextPub === 'Publié' };
    if (IS_SUPABASE_CONFIGURED && authSession?.mode === 'supabase') {
      await supabaseRest.upsertProperty(toSupabaseRow(updated), authSession.token, true);
      await loadProperties(authSession.token);
    } else {
      persistLocalProperties(properties.map((p) => (p.id === prop.id ? updated : p)));
    }
    showToast(`Statut de publication : ${nextPub}`);
  };

  const handleToggleFeatured = async (prop: any) => {
    const updated = { ...prop, featured: !prop.featured };
    if (IS_SUPABASE_CONFIGURED && authSession?.mode === 'supabase') {
      await supabaseRest.upsertProperty(toSupabaseRow(updated), authSession.token, true);
      await loadProperties(authSession.token);
    } else {
      persistLocalProperties(properties.map((p) => (p.id === prop.id ? updated : p)));
    }
    showToast(updated.featured ? 'Annonce mise en avant.' : 'Mise en avant retirée.');
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmTarget) return;
    const targetId = deleteConfirmTarget.id;
    if (IS_SUPABASE_CONFIGURED && authSession?.mode === 'supabase') {
      await supabaseRest.deleteProperty(targetId, authSession.token);
      await loadProperties(authSession.token);
    } else {
      persistLocalProperties(properties.filter((p) => p.id !== targetId));
    }
    setDeleteConfirmTarget(null);
    showToast('Annonce supprimée définitivement.');
  };

  const formatPriceFcfa = (price: number | null | undefined, unit = '') => {
    if (price === null || price === undefined || Number.isNaN(price)) {
      return 'Prix non communiqué';
    }
    return `${new Intl.NumberFormat('fr-FR').format(price)} FCFA ${unit}`.trim();
  };

  // ==========================================================================
  // RENDU 1 : PAGE DE CONNEXION PRIVÉE (/gestion-privee) — STYLE PRIMEESTATE
  // ==========================================================================
  if (!authSession) {
    return (
      <div
        style={{ fontFamily: "'Manrope', system-ui, -apple-system, sans-serif" }}
        className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-[#0056A3] via-[#3B5BDB] to-[#5F3DC4]"
      >
        <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* PARTIE GAUCHE BLEUE : PRÉSENTATION BOÉ MULTI-SERVICES */}
          <div className="md:col-span-5 bg-gradient-to-b from-[#0056A3] to-[#003B73] text-white p-7 sm:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <BoeLogo light />
              <div className="pt-2 space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide">
                  Accès Réservé · /gestion-privee
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
                  BOÉ MULTI-SERVICES Admin
                </h1>
                <p className="text-sm text-blue-100 leading-relaxed">
                  Bienvenue dans votre espace de gestion immobilière centralisé. Pilotez l’ensemble des annonces de Pointe-Noire en temps réel.
                </p>
              </div>
            </div>

            <ul className="space-y-3 text-sm font-medium text-blue-50">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Gestion complète des biens (Louer & Acheter)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Synchronisation directe avec le site public</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Photos haute définition & vidéos (MP4/MOV)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Tarifs FCFA & disponibilités instantanées</span>
              </li>
            </ul>
          </div>

          {/* PARTIE DROITE BLANCHE : FORMULAIRE DE CONNEXION ADMINISTRATEUR */}
          <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center bg-white">
            <div className="max-w-md w-full mx-auto space-y-6">
              <div className="text-center md:text-left space-y-1.5">
                <h2 className="text-2xl font-bold text-slate-900">Connexion Administrateur</h2>
                <p className="text-sm text-slate-500">
                  Connectez-vous à votre espace privé pour gérer le catalogue immobilier.
                </p>
              </div>

              {loginError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#D61F26] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Identifiant ou E-mail administrateur
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#0056A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      placeholder="admin@boemultiservices.cg"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0056A3] focus:ring-2 focus:ring-[#0056A3]/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#0056A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0056A3] focus:ring-2 focus:ring-[#0056A3]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-[#0056A3]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#0056A3] to-[#003F7A] hover:from-[#004482] hover:to-[#002D57] text-white font-semibold text-sm shadow-lg shadow-[#0056A3]/25 transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loginLoading ? 'Vérification en cours...' : 'Se connecter à l’espace Manager'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>BOÉ MULTI-SERVICES © {new Date().getFullYear()}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                  <Database className="w-3.5 h-3.5 text-[#0056A3]" />
                  {IS_SUPABASE_CONFIGURED ? 'Connecté à Supabase' : 'Prêt pour Supabase'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // RENDU 2 : ESPACE MANAGER PROTÉGÉ (MOBILE-FIRST + INSPIRATION OMAH)
  // ==========================================================================
  return (
    <div
      style={{ fontFamily: "'Manrope', system-ui, -apple-system, sans-serif" }}
      className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col pb-24 md:pb-10"
    >
      {/* Notification Toast */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-slate-900 text-white px-4 py-3.5 rounded-2xl shadow-xl text-sm font-semibold flex items-center gap-2.5 border border-slate-700">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="flex-1">{toastMessage}</span>
        </div>
      )}

      {/* EN-TÊTE DU MANAGER : AJOUTER UN BIEN À GAUCHE + PAGES SPÉCIALES IMMO & AUTO */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Côté Gauche : Logo + Bouton Ajouter un bien à gauche + Pages dédiées Immo & Auto */}
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              onClick={() => setActiveTab('immo-list')}
              className="text-left focus:outline-none shrink-0"
            >
              <BoeLogo />
            </button>

            <nav className="hidden md:flex items-center gap-2">
              <button
                onClick={() =>
                  openCreateForm(activeTab === 'auto-list' ? 'auto' : 'immobilier')
                }
                className="px-4 py-2.5 rounded-xl text-sm font-bold transition flex items-center gap-2 shadow-xs bg-[#D61F26] hover:bg-[#b5181e] text-white"
              >
                <Plus className="w-4 h-4" />
                {activeTab === 'auto-list' ? 'Ajouter un véhicule' : 'Ajouter un bien'}
              </button>

              <button
                onClick={() => {
                  setActiveTab('immo-list');
                  setFilterPropertyType('Tous');
                }}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                  activeTab === 'immo-list'
                    ? 'bg-[#0056A3] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Immobilier ({stats.immoCount})
              </button>

              <button
                onClick={() => {
                  setActiveTab('auto-list');
                  setFilterPropertyType('Tous');
                }}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                  activeTab === 'auto-list'
                    ? 'bg-[#0056A3] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Car className="w-4 h-4" />
                Gestion Auto ({stats.autoCount})
              </button>
            </nav>
          </div>

          {/* Côté Droit : Déconnexion */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleLogout}
              title="Se déconnecter"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-700 hover:text-[#D61F26] text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          VUE A : PAGE SPÉCIALE IMMOBILIER OU PAGE SPÉCIALE GESTION AUTO
         ==================================================================== */}
      {(activeTab === 'immo-list' || activeTab === 'auto-list') && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
          {/* En-tête de la page dédiée */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => openCreateForm(currentSectionCategory)}
                className="px-4 py-3 rounded-xl bg-[#D61F26] hover:bg-[#b5181e] text-white text-xs sm:text-sm font-bold shadow-sm flex items-center justify-center gap-2 transition shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {currentSectionCategory === 'auto'
                    ? 'Ajouter un véhicule'
                    : 'Ajouter un bien'}
                </span>
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {currentSectionCategory === 'auto'
                    ? 'Page Spéciale — Gestion Auto'
                    : 'Page Spéciale — Gestion Immobilière'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {currentSectionCategory === 'auto'
                    ? 'Gérez la location et la vente de vos véhicules sur tout le territoire congolais.'
                    : 'Gérez vos appartements, maisons, villas et terrains sur tout le territoire congolais.'}
                </p>
              </div>
            </div>
          </div>

          {/* Compteurs réels de la page active */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={() => {
                setFilterPublication('Tous');
                setFilterAvailability('Tous');
              }}
              className="bg-white border border-slate-200 hover:border-[#0056A3] rounded-2xl p-4 text-left transition"
            >
              <span className="text-xs font-semibold text-slate-500">
                {currentSectionCategory === 'auto' ? 'Total véhicules' : 'Total biens immo'}
              </span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</p>
            </button>
            <button
              onClick={() => setFilterPublication('Publié')}
              className="bg-white border border-slate-200 hover:border-emerald-500 rounded-2xl p-4 text-left transition"
            >
              <span className="text-xs font-semibold text-emerald-700">Publiés (En ligne)</span>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.published}</p>
            </button>
            <button
              onClick={() => setFilterAvailability('Disponible')}
              className="bg-white border border-slate-200 hover:border-[#0056A3] rounded-2xl p-4 text-left transition"
            >
              <span className="text-xs font-semibold text-[#0056A3]">Disponibles</span>
              <p className="text-2xl font-bold text-[#0056A3] mt-1">{stats.available}</p>
            </button>
            <button
              onClick={() => setFilterPublication('Brouillon')}
              className="bg-white border border-slate-200 hover:border-amber-500 rounded-2xl p-4 text-left transition"
            >
              <span className="text-xs font-semibold text-amber-700">Brouillons / Dépubliés</span>
              <p className="text-2xl font-bold text-amber-600 mt-1">
                {stats.drafts + stats.unpublished}
              </p>
            </button>
          </div>

          {/* Barre de recherche & Filtres spécifiques à la page active */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={
                    currentSectionCategory === 'auto'
                      ? 'Rechercher par véhicule, marque, zone au Congo ou référence (ex: BOE-AUTO-001)...'
                      : 'Rechercher par titre, ville/quartier au Congo ou référence (ex: BOE-PNR-001)...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056A3]"
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="sm:hidden px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-800 flex items-center justify-center gap-2"
              >
                <Filter className="w-4 h-4 text-[#0056A3]" />
                Filtres avancés
              </button>
            </div>

            <div
              className={`${
                mobileFiltersOpen ? 'grid' : 'hidden sm:grid'
              } grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1`}
            >
              {/* Filtre Transaction */}
              <select
                value={filterTransaction}
                onChange={(e) => setFilterTransaction(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white text-slate-700 focus:border-[#0056A3]"
              >
                <option value="Tous">Toutes transactions</option>
                <option value="Louer">À louer ({stats.forRent})</option>
                <option value="Acheter">À vendre ({stats.forSale})</option>
              </select>

              {/* Filtre Type de logement OU Catégorie véhicule */}
              <select
                value={filterPropertyType}
                onChange={(e) => setFilterPropertyType(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white text-slate-700 focus:border-[#0056A3]"
              >
                <option value="Tous">
                  {currentSectionCategory === 'auto'
                    ? 'Toutes catégories de véhicule'
                    : 'Tous types de logement'}
                </option>
                {(currentSectionCategory === 'auto' ? VEHICLE_TYPES : PROPERTY_TYPES).map(
                  (type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  )
                )}
              </select>

              {/* Filtre Disponibilité */}
              <select
                value={filterAvailability}
                onChange={(e) => setFilterAvailability(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white text-slate-700 focus:border-[#0056A3]"
              >
                <option value="Tous">Toutes disponibilités</option>
                {AVAILABILITY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              {/* Filtre Publication */}
              <select
                value={filterPublication}
                onChange={(e) => setFilterPublication(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white text-slate-700 focus:border-[#0056A3]"
              >
                <option value="Tous">Tous statuts de publication</option>
                {PUBLICATION_STATUSES.map((pub) => (
                  <option key={pub} value={pub}>
                    {pub}
                  </option>
                ))}
              </select>
            </div>

            {(filterTransaction !== 'Tous' ||
              filterPropertyType !== 'Tous' ||
              filterAvailability !== 'Tous' ||
              filterPublication !== 'Tous' ||
              searchQuery.trim() !== '') && (
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-slate-500 font-semibold">
                  {filteredProperties.length} annonce(s) trouvée(s)
                </span>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterTransaction('Tous');
                    setFilterPropertyType('Tous');
                    setFilterAvailability('Tous');
                    setFilterPublication('Tous');
                  }}
                  className="font-semibold text-[#D61F26] hover:underline"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            )}
          </div>

          {/* Liste des cartes immobilières ou véhicules */}
          {loadingProperties ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm font-semibold text-slate-500">
              Chargement des annonces depuis la base de données...
            </div>
          ) : filteredProperties.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
              <div className="space-y-1">
                <p className="text-base font-bold text-slate-800">
                  {currentSectionCategory === 'auto'
                    ? 'Aucun véhicule enregistré pour le moment.'
                    : 'Aucun bien immobilier enregistré pour le moment.'}
                </p>
                <p className="text-xs sm:text-sm text-slate-500">
                  Cliquez sur le bouton ci-dessous pour créer et publier votre première annonce sur le site public.
                </p>
              </div>
              <div>
                <button
                  onClick={() => openCreateForm(currentSectionCategory)}
                  className="px-5 py-3 rounded-xl bg-[#D61F26] text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {currentSectionCategory === 'auto'
                    ? 'Ajouter un véhicule'
                    : 'Ajouter un bien immobilier'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredProperties.map((prop) => {
                const isAuto = prop.category === 'auto';
                const cover =
                  prop.media?.find((m: any) => m.isCover && m.type === 'image') ||
                  prop.media?.find((m: any) => m.type === 'image') ||
                  prop.media?.[0];
                const videoCount = prop.media?.filter((m: any) => m.type === 'video').length || 0;

                const pubBadgeStyle =
                  prop.publicationStatus === 'Publié'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : prop.publicationStatus === 'Brouillon'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';

                const statusBadgeStyle =
                  prop.status === 'Disponible'
                    ? 'bg-blue-50 text-[#0056A3]'
                    : prop.status === 'Réservé'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-red-50 text-[#D61F26]';

                return (
                  <article
                    key={prop.id}
                    className="bg-white border border-slate-200 hover:border-[#0056A3]/60 rounded-2xl overflow-hidden shadow-xs transition"
                  >
                    <div className="flex flex-col lg:flex-row">
                      {/* Vignette photo principale */}
                      <div className="relative lg:w-72 aspect-16/10 lg:aspect-auto bg-slate-100 shrink-0">
                        {cover?.type === 'video' ? (
                          <video src={cover.url} className="w-full h-full object-cover" muted />
                        ) : (
                          <img
                            src={cover?.url}
                            alt={prop.title}
                            className="w-full h-full object-cover"
                          />
                        )}

                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-900/85 text-white text-[11px] font-bold">
                            {prop.reference}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold ${
                              isAuto ? 'bg-[#D61F26]' : 'bg-[#0056A3]'
                            }`}
                          >
                            {isAuto ? 'Auto · ' : ''}
                            {prop.transactionType === 'Louer' ? 'À louer' : 'À vendre'}
                          </span>
                        </div>

                        {videoCount > 0 && (
                          <span className="absolute bottom-3 right-3 px-2 py-1 rounded-lg bg-black/75 text-white text-[11px] font-semibold flex items-center gap-1">
                            <Video className="w-3.5 h-3.5" /> {videoCount} vidéo(s)
                          </span>
                        )}
                      </div>

                      {/* Contenu & Métadonnées */}
                      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-2.5">
                          {/* Ligne supérieure : Statuts + Étoile vedette */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${pubBadgeStyle}`}
                              >
                                {prop.publicationStatus}
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${statusBadgeStyle}`}
                              >
                                {prop.status}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                                {prop.propertyType}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleFeatured(prop)}
                              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1 transition ${
                                prop.featured
                                  ? 'bg-amber-50 border-amber-300 text-amber-700'
                                  : 'bg-white border-slate-200 text-slate-500 hover:text-amber-600'
                              }`}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  prop.featured ? 'fill-amber-400 text-amber-400' : ''
                                }`}
                              />
                              {prop.featured ? 'En avant' : 'Mettre en avant'}
                            </button>
                          </div>

                          {/* Titre, Quartier & Prix FCFA + Mention À débattre en bleu */}
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div>
                              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                                {prop.title}
                              </h2>
                              <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3.5 h-3.5 text-[#D61F26] shrink-0" />
                                {prop.neighborhood} · {prop.location}
                              </p>
                            </div>
                            <div className="sm:text-right shrink-0">
                              <div className="flex flex-wrap sm:justify-end items-center gap-2">
                                <p className="text-lg sm:text-xl font-bold text-[#0056A3]">
                                  {formatPriceFcfa(prop.price, prop.priceUnit)}
                                </p>
                                {prop.negotiable === 'debattre' && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-[#0056A3]/30 text-[#0056A3] text-xs font-bold">
                                    À débattre
                                  </span>
                                )}
                              </div>
                              {prop.priceComment && (
                                <p className="text-xs text-slate-500 mt-0.5">{prop.priceComment}</p>
                              )}
                            </div>
                          </div>

                          {/* Caractéristiques rapides (Immobilier vs Automobile) */}
                          {isAuto ? (
                            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 pt-1">
                              {(prop.vehicleBrand || prop.vehicleModel) && (
                                <span className="flex items-center gap-1">
                                  <Car className="w-4 h-4 text-[#0056A3]" />
                                  {[prop.vehicleBrand, prop.vehicleModel, prop.vehicleYear]
                                    .filter(Boolean)
                                    .join(' ')}
                                </span>
                              )}
                              {prop.transmission && (
                                <span className="flex items-center gap-1">
                                  <Settings2 className="w-4 h-4 text-slate-400" />
                                  {prop.transmission}
                                </span>
                              )}
                              {prop.fuelType && (
                                <span className="flex items-center gap-1">
                                  <Fuel className="w-4 h-4 text-slate-400" />
                                  {prop.fuelType}
                                </span>
                              )}
                              {prop.seats && (
                                <span className="flex items-center gap-1">
                                  <Users className="w-4 h-4 text-slate-400" />
                                  {prop.seats} places
                                </span>
                              )}
                              {prop.chauffeurOption && (
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#0056A3]">
                                  {prop.chauffeurOption}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 pt-1">
                              <span className="flex items-center gap-1">
                                <BedDouble className="w-4 h-4 text-slate-400" />
                                {prop.bedrooms} ch.
                              </span>
                              <span className="flex items-center gap-1">
                                <Bath className="w-4 h-4 text-slate-400" />
                                {prop.bathrooms} sdb.
                              </span>
                              {prop.area && (
                                <span className="flex items-center gap-1">
                                  <Maximize2 className="w-4 h-4 text-slate-400" />
                                  {prop.area} m²
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Barre d'actions Manager (tactile optimisé mobile) */}
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          {/* Sélecteur rapide de disponibilité */}
                          <div className="flex items-center gap-2">
                            <label className="text-xs font-semibold text-slate-500">
                              Disponibilité :
                            </label>
                            <select
                              value={prop.status}
                              onChange={(e) => handleQuickStatusChange(prop, e.target.value)}
                              className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white text-slate-800 focus:border-[#0056A3]"
                            >
                              {AVAILABILITY_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Boutons d'action */}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(prop)}
                              className="px-3.5 py-2 rounded-xl bg-[#0056A3] hover:bg-[#004482] text-white text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Modifier
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTogglePublication(prop)}
                              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                                prop.publicationStatus === 'Publié'
                                  ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              <Globe className="w-3.5 h-3.5" />
                              {prop.publicationStatus === 'Publié' ? 'Dépublier' : 'Publier'}
                            </button>

                            <button
                              type="button"
                              onClick={() => setPreviewPublicModal(prop)}
                              className="px-3 py-2 rounded-xl border border-slate-200 hover:border-[#0056A3] text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Voir fiche publique</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteConfirmTarget(prop)}
                              className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-[#D61F26] text-[#D61F26] hover:text-white transition"
                              title="Supprimer l'annonce"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* ====================================================================
          VUE B : FORMULAIRE AJOUTER / MODIFIER UN BIEN (IMMOBILIER & AUTO)
         ==================================================================== */}
      {activeTab === 'form' && (
        <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0056A3]">
                {editingPropertyId
                  ? `Modification · ${formData.reference}`
                  : `Nouvelle annonce ${formData.category === 'auto' ? 'Auto' : 'Immobilier'} · ${formData.reference}`}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                {editingPropertyId
                  ? formData.category === 'auto'
                    ? 'Modifier le véhicule'
                    : 'Modifier le bien immobilier'
                  : formData.category === 'auto'
                  ? 'Ajouter un véhicule (Location / Vente)'
                  : 'Ajouter un bien immobilier'}
              </h1>
            </div>
            <button
              type="button"
              onClick={() =>
                setActiveTab(formData.category === 'auto' ? 'auto-list' : 'immo-list')
              }
              className="self-start sm:self-auto px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Retour à la liste
            </button>
          </div>

          {/* Sélecteur Catégorie (Immobilier vs Gestion Auto) */}
          {!editingPropertyId && (
            <div className="bg-white border border-slate-200 rounded-2xl p-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormData(emptyFormState('immobilier'))}
                className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                  formData.category === 'immobilier'
                    ? 'bg-[#0056A3] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Bien Immobilier
              </button>
              <button
                type="button"
                onClick={() => setFormData(emptyFormState('auto'))}
                className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                  formData.category === 'auto'
                    ? 'bg-[#D61F26] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Car className="w-4 h-4" />
                Véhicule (Gestion Auto)
              </button>
            </div>
          )}

          {formError && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-semibold text-[#D61F26] flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* SECTION A : INFORMATIONS GÉNÉRALES */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0056A3] text-white text-xs flex items-center justify-center">
                A
              </span>
              Informations générales
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  Titre de l’annonce *
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    formData.category === 'auto'
                      ? 'Ex: Toyota Land Cruiser Prado TXL 4x4 Automatique'
                      : 'Ex: Appartement Moderne 3 Chambres Résidence Sécurisée'
                  }
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:border-[#0056A3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  Référence automatique
                </label>
                <input
                  type="text"
                  readOnly
                  value={formData.reference}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-[#0056A3]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  Type de transaction *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'Louer', label: 'À louer' },
                    { id: 'Acheter', label: 'À vendre' },
                  ].map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, transactionType: tr.id })}
                      className={`py-3 rounded-xl border text-xs sm:text-sm font-bold transition ${
                        formData.transactionType === tr.id
                          ? 'border-[#0056A3] bg-[#0056A3] text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {tr.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  {formData.category === 'auto'
                    ? 'Catégorie de véhicule *'
                    : 'Type de logement *'}
                </label>
                <select
                  value={formData.propertyType}
                  onChange={(e) => setFormData({ ...formData, propertyType: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-semibold bg-white focus:border-[#0056A3]"
                >
                  {(formData.category === 'auto' ? VEHICLE_TYPES : PROPERTY_TYPES).map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* SECTION B : LOCALISATION SUR L'ENSEMBLE DU TERRITOIRE CONGOLAIS */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0056A3] text-white text-xs flex items-center justify-center">
                B
              </span>
              Zone de mise à disposition & Localisation (Congo)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  Zone de mise à disposition (Ville / Quartier au Congo) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Pointe-Noire (Centre-ville), Brazzaville (Poto-Poto), Dolisie, Oyo..."
                  value={formData.neighborhood}
                  onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-semibold focus:border-[#0056A3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  {formData.category === 'auto'
                    ? 'Point précis de retrait ou livraison'
                    : 'Adresse précise ou repère de localisation'}
                </label>
                <input
                  type="text"
                  placeholder={
                    formData.category === 'auto'
                      ? 'Ex: Aéroport Agostinho Neto, Agence Centre-ville, livraison à domicile...'
                      : 'Ex: Avenue Charles de Gaulle, près du rond-point...'
                  }
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:border-[#0056A3] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* SECTION C : CARACTÉRISTIQUES (IMMOBILIER OU AUTOMOBILE) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0056A3] text-white text-xs flex items-center justify-center">
                C
              </span>
              {formData.category === 'auto'
                ? 'Caractéristiques techniques du véhicule'
                : 'Caractéristiques du bien'}
            </h2>

            {formData.category === 'auto' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Marque *
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Toyota, Hyundai, Kia..."
                    value={formData.vehicleBrand}
                    onChange={(e) => setFormData({ ...formData, vehicleBrand: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:border-[#0056A3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Modèle *
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Prado, Tucson, Hilux..."
                    value={formData.vehicleModel}
                    onChange={(e) => setFormData({ ...formData, vehicleModel: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:border-[#0056A3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Année
                  </label>
                  <input
                    type="number"
                    min="1990"
                    max="2030"
                    placeholder="2023"
                    value={formData.vehicleYear}
                    onChange={(e) => setFormData({ ...formData, vehicleYear: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:border-[#0056A3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Boîte de vitesse
                  </label>
                  <select
                    value={formData.transmission}
                    onChange={(e) => setFormData({ ...formData, transmission: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white focus:border-[#0056A3]"
                  >
                    {TRANSMISSION_TYPES.map((tr) => (
                      <option key={tr} value={tr}>
                        {tr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Carburant
                  </label>
                  <select
                    value={formData.fuelType}
                    onChange={(e) => setFormData({ ...formData, fuelType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white focus:border-[#0056A3]"
                  >
                    {FUEL_TYPES.map((fl) => (
                      <option key={fl} value={fl}>
                        {fl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nombre de places
                  </label>
                  <input
                    type="number"
                    min="2"
                    max="30"
                    value={formData.seats}
                    onChange={(e) => setFormData({ ...formData, seats: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:border-[#0056A3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kilométrage (km)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Ex: 45000"
                    value={formData.mileage}
                    onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:border-[#0056A3]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Service chauffeur
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {CHAUFFEUR_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setFormData({ ...formData, chauffeurOption: opt })}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                          formData.chauffeurOption === opt
                            ? 'border-[#0056A3] bg-blue-50 text-[#0056A3]'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { key: 'bedrooms', label: 'Chambres' },
                  { key: 'bathrooms', label: 'Salles de bain' },
                  { key: 'livingRooms', label: 'Salons' },
                  { key: 'kitchens', label: 'Cuisines' },
                  { key: 'parkingSpaces', label: 'Places parking' },
                  { key: 'area', label: 'Superficie (m²)' },
                  { key: 'floors', label: "Nombre d'étages" },
                  { key: 'apartmentFloor', label: 'Étage du logement' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={formData[field.key]}
                      onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:border-[#0056A3] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION D : PRIX EXCLUSIVEMENT EN FCFA */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0056A3] text-white text-xs flex items-center justify-center">
                D
              </span>
              Tarification en Francs CFA (FCFA)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'fixe', label: 'Prix fixe' },
                { id: 'debattre', label: 'Prix à débattre' },
                { id: 'non_communique', label: 'Prix non communiqué' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, negotiable: opt.id })}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                    formData.negotiable === opt.id
                      ? 'border-[#0056A3] bg-blue-50 text-[#0056A3]'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {formData.negotiable !== 'non_communique' && (
              <>
                {formData.transactionType === 'Louer' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Prix journalier (FCFA / jour)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Ex: 35000"
                        value={formData.priceDaily}
                        onChange={(e) => setFormData({ ...formData, priceDaily: e.target.value })}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-bold text-[#0056A3] focus:border-[#0056A3]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Prix hebdomadaire (FCFA / sem.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Ex: 210000"
                        value={formData.priceWeekly}
                        onChange={(e) => setFormData({ ...formData, priceWeekly: e.target.value })}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-bold text-[#0056A3] focus:border-[#0056A3]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Prix mensuel (FCFA / mois)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Ex: 450000"
                        value={formData.priceMonthly}
                        onChange={(e) => setFormData({ ...formData, priceMonthly: e.target.value })}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-bold text-[#0056A3] focus:border-[#0056A3]"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Prix total de vente (FCFA) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Ex: 85000000"
                      value={formData.salePrice}
                      onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-base font-bold text-[#0056A3] focus:border-[#0056A3]"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Commentaire facultatif sur le prix
              </label>
              <input
                type="text"
                placeholder="Ex: Caution 2 mois, charges comprises, ou négociable après visite..."
                value={formData.priceComment}
                onChange={(e) => setFormData({ ...formData, priceComment: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-700 focus:border-[#0056A3]"
              />
              <p className="text-xs text-slate-500 mt-1">
                Affiché juste sous le tarif avec la même taille de police secondaire.
              </p>
            </div>
          </section>

          {/* SECTION E : PHOTOS ET VIDÉOS (MODÈLE OMAH GALERIE & UPLOAD) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#0056A3] text-white text-xs flex items-center justify-center">
                  E
                </span>
                Photos & Vidéos de l’annonce
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                Max 2 vidéos (MP4/MOV · ≤ 30 Mo)
              </span>
            </div>

            {/* Zone glisser-déposer & sélection mobile/PC */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingMedia(true);
              }}
              onDragLeave={() => setIsDraggingMedia(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingMedia(false);
                handlePhotoFiles(e.dataTransfer.files);
              }}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition space-y-3 ${
                isDraggingMedia
                  ? 'border-[#0056A3] bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="w-full sm:w-auto px-4 py-3 rounded-xl bg-[#0056A3] hover:bg-[#004482] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-xs"
                >
                  <ImageIcon className="w-4 h-4" />
                  Importer des photos (Multiple)
                </button>

                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="w-full sm:w-auto px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-xs"
                >
                  <Video className="w-4 h-4" />
                  Importer une vidéo (MP4 / MOV)
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Glissez-déposez vos photos ici ou sélectionnez-les depuis votre téléphone / ordinateur.
              </p>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handlePhotoFiles(e.target.files)}
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/quicktime,.mp4,.mov"
                className="hidden"
                onChange={(e) => handleVideoFiles(e.target.files)}
              />
            </div>

            {/* Barre de progression d'importation */}
            {uploadProgress !== null && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-[#0056A3]">
                  <span>Importation des médias en cours...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0056A3] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Ajout d'un lien vidéo externe facultatif */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                placeholder="Ou coller un lien vidéo externe (https://...)"
                value={formData.externalVideoUrl}
                onChange={(e) => setFormData({ ...formData, externalVideoUrl: e.target.value })}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-[#0056A3]"
              />
              <button
                type="button"
                onClick={handleAddExternalVideo}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:border-[#0056A3] text-xs font-semibold text-slate-800 bg-white"
              >
                Ajouter le lien vidéo
              </button>
            </div>

            {/* Grille de prévisualisation, réorganisation et choix photo principale */}
            {formData.media.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 pt-2">
                {formData.media.map((m: any, idx: number) => (
                  <div
                    key={m.id}
                    className={`border-2 rounded-2xl overflow-hidden bg-slate-50 flex flex-col ${
                      m.isCover ? 'border-[#0056A3]' : 'border-slate-200'
                    }`}
                  >
                    <div className="relative aspect-16/10 bg-slate-900">
                      {m.type === 'video' ? (
                        <video
                          src={m.url}
                          controls
                          className="w-full h-full object-contain bg-black"
                        />
                      ) : (
                        <img src={m.url} alt="" className="w-full h-full object-cover" />
                      )}

                      {m.isCover && m.type === 'image' && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#0056A3] text-white text-[10px] font-bold">
                          Photo principale
                        </span>
                      )}
                      {m.type === 'video' && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#D61F26] text-white text-[10px] font-bold">
                          Vidéo
                        </span>
                      )}
                    </div>

                    <div className="p-2.5 flex items-center justify-between gap-1 bg-white">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveMedia(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30"
                          title="Monter"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMedia(idx, 1)}
                          disabled={idx === formData.media.length - 1}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30"
                          title="Descendre"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {m.type === 'image' && !m.isCover && (
                        <button
                          type="button"
                          onClick={() => handleSetCoverPhoto(m.id)}
                          className="px-2 py-1 rounded-lg bg-blue-50 text-[#0056A3] text-[11px] font-semibold"
                        >
                          Principale
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoveMedia(m.id)}
                        className="p-1.5 rounded-lg bg-red-50 text-[#D61F26] hover:bg-[#D61F26] hover:text-white transition"
                        title="Supprimer ce média"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION F : ÉQUIPEMENTS */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0056A3] text-white text-xs flex items-center justify-center">
                F
              </span>
              {formData.category === 'auto'
                ? 'Équipements & Options du véhicule'
                : 'Équipements & Commodités'}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(formData.category === 'auto' ? ALL_AUTO_EQUIPMENTS : ALL_AMENITIES).map(
                (amenity) => {
                  const checked = formData.amenities.includes(amenity);
                  return (
                    <button
                      key={amenity}
                      type="button"
                      onClick={() => toggleAmenity(amenity)}
                      className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition ${
                        checked
                          ? 'border-[#0056A3] bg-blue-50 text-[#0056A3]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-[#0056A3] border-[#0056A3] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <span className="truncate">{amenity}</span>
                    </button>
                  );
                }
              )}
            </div>
          </section>

          {/* SECTION G : STATUTS INDÉPENDANTS & MISE EN AVANT */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0056A3] text-white text-xs flex items-center justify-center">
                G
              </span>
              Statuts & Visibilité
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  Statut de disponibilité du bien
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-bold bg-white focus:border-[#0056A3]"
                >
                  {AVAILABILITY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Indépendant de la publication : un bien « Réservé » peut rester affiché en ligne.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1.5">
                  Statut de publication sur le site public
                </label>
                <select
                  value={formData.publicationStatus}
                  onChange={(e) =>
                    setFormData({ ...formData, publicationStatus: e.target.value })
                  }
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-bold bg-white focus:border-[#0056A3]"
                >
                  {PUBLICATION_STATUSES.map((pub) => (
                    <option key={pub} value={pub}>
                      {pub}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="w-4 h-4 accent-[#0056A3]"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">Mettre cette annonce en avant</p>
                <p className="text-xs text-slate-500">
                  L’annonce apparaîtra en priorité en tête du catalogue public BOÉ MULTI-SERVICES.
                </p>
              </div>
            </label>
          </section>

          {/* SECTION H : VALIDATION */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
            <button
              type="button"
              onClick={() =>
                setActiveTab(formData.category === 'auto' ? 'auto-list' : 'immo-list')
              }
              className="px-5 py-3.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={savingForm}
              onClick={() => handleSaveProperty('Brouillon')}
              className="px-5 py-3.5 rounded-xl border-2 border-[#0056A3] text-[#0056A3] hover:bg-blue-50 text-sm font-semibold transition"
            >
              Enregistrer en brouillon
            </button>
            <button
              type="button"
              disabled={savingForm}
              onClick={() => handleSaveProperty('Publié')}
              className="px-6 py-3.5 rounded-xl bg-[#0056A3] hover:bg-[#004482] text-white text-sm font-semibold shadow-md transition"
            >
              {savingForm ? 'Enregistrement...' : "Publier l'annonce"}
            </button>
          </div>
        </main>
      )}

      {/* ====================================================================
          BARRE DE NAVIGATION FIXE MOBILE (AJOUTER À GAUCHE + PAGES IMMO & AUTO)
         ==================================================================== */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 grid grid-cols-3 h-16 px-1">
        <button
          type="button"
          onClick={() => openCreateForm(activeTab === 'auto-list' ? 'auto' : 'immobilier')}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[#D61F26]"
        >
          <Plus className="w-5 h-5" />
          <span>{activeTab === 'auto-list' ? 'Ajouter véhicule' : 'Ajouter un bien'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('immo-list');
            setFilterPropertyType('Tous');
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
            activeTab === 'immo-list' ? 'text-[#0056A3]' : 'text-slate-500'
          }`}
        >
          <Building2 className="w-5 h-5" />
          <span>Immobilier ({stats.immoCount})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('auto-list');
            setFilterPropertyType('Tous');
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
            activeTab === 'auto-list' ? 'text-[#0056A3]' : 'text-slate-500'
          }`}
        >
          <Car className="w-5 h-5" />
          <span>Gestion Auto ({stats.autoCount})</span>
        </button>
      </nav>

      {/* ====================================================================
          MODALE DE CONFIRMATION DE SUPPRESSION
         ==================================================================== */}
      {deleteConfirmTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#D61F26] flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">Supprimer cette annonce ?</h3>
              <p className="text-sm text-slate-600">
                Vous êtes sur le point de supprimer définitivement le bien{' '}
                <strong>{deleteConfirmTarget.reference}</strong> ({deleteConfirmTarget.title}). Cette action retirera immédiatement l’annonce du site public.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-xl bg-[#D61F26] hover:bg-[#b5181e] text-white text-sm font-semibold"
              >
                Confirmer la suppression
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODALE D'APERÇU TEL QUE VU SUR LE SITE PUBLIC BOÉ MULTI-SERVICES
         ==================================================================== */}
      {previewPublicModal && (
        <div
          onClick={() => setPreviewPublicModal(null)}
          className="fixed inset-0 z-[100] bg-slate-950/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl my-auto"
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0056A3]">
                Aperçu fiche publique · {previewPublicModal.reference}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPublicModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-16/10 bg-slate-900 relative">
              {previewPublicModal.media?.[0]?.type === 'video' ? (
                <video
                  src={previewPublicModal.media[0].url}
                  controls
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <img
                  src={
                    (
                      previewPublicModal.media?.find((m: any) => m.isCover) ||
                      previewPublicModal.media?.[0]
                    )?.url
                  }
                  alt={previewPublicModal.title}
                  className="w-full h-full object-cover"
                />
              )}
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#0056A3] text-white text-xs font-semibold">
                {previewPublicModal.status !== 'Disponible'
                  ? previewPublicModal.status
                  : previewPublicModal.transactionType === 'Louer'
                  ? 'À louer'
                  : 'À vendre'}
              </span>
            </div>

            <div className="p-5 space-y-4 bg-white">
              {previewPublicModal.publicationStatus !== 'Publié' && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                  Attention : cette annonce est actuellement en « {previewPublicModal.publicationStatus} » et n’est pas visible par les visiteurs publics.
                </div>
              )}

              {/* Prix FCFA + Mention À débattre en bleu (#0056A3) */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xl font-bold text-[#0056A3]">
                      {formatPriceFcfa(previewPublicModal.price, previewPublicModal.priceUnit)}
                    </span>
                    {previewPublicModal.negotiable === 'debattre' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-[#0056A3]/30 text-[#0056A3] text-xs font-bold">
                        À débattre
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-400">
                    {previewPublicModal.propertyType}
                  </span>
                </div>
                {previewPublicModal.priceComment && (
                  <p className="text-xs text-slate-500">{previewPublicModal.priceComment}</p>
                )}
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">{previewPublicModal.title}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D61F26]" />
                  {previewPublicModal.location}
                </p>
              </div>

              {/* Caractéristiques complètes visibles sur la fiche publique */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Caractéristiques
                </p>
                {previewPublicModal.category === 'auto' ? (
                  <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700 bg-slate-50 p-3 rounded-xl">
                    {previewPublicModal.vehicleBrand && (
                      <div>Marque : {previewPublicModal.vehicleBrand}</div>
                    )}
                    {previewPublicModal.vehicleModel && (
                      <div>Modèle : {previewPublicModal.vehicleModel}</div>
                    )}
                    {previewPublicModal.vehicleYear && (
                      <div>Année : {previewPublicModal.vehicleYear}</div>
                    )}
                    {previewPublicModal.transmission && (
                      <div>Boîte : {previewPublicModal.transmission}</div>
                    )}
                    {previewPublicModal.fuelType && (
                      <div>Carburant : {previewPublicModal.fuelType}</div>
                    )}
                    {previewPublicModal.seats && (
                      <div>Places : {previewPublicModal.seats}</div>
                    )}
                    {previewPublicModal.mileage !== '' && previewPublicModal.mileage !== null && (
                      <div>Kilométrage : {previewPublicModal.mileage} km</div>
                    )}
                    {previewPublicModal.chauffeurOption && (
                      <div className="col-span-2 text-[#0056A3]">
                        Formule : {previewPublicModal.chauffeurOption}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-semibold text-slate-700 bg-slate-50 p-3 rounded-xl">
                    <div>Chambres : {previewPublicModal.bedrooms}</div>
                    <div>Salles de bain : {previewPublicModal.bathrooms}</div>
                    <div>Salons : {previewPublicModal.livingRooms ?? 1}</div>
                    <div>Cuisines : {previewPublicModal.kitchens ?? 1}</div>
                    <div>Parking : {previewPublicModal.parkingSpaces ?? 0}</div>
                    {previewPublicModal.area && <div>Superficie : {previewPublicModal.area} m²</div>}
                    {previewPublicModal.floors && <div>Étages : {previewPublicModal.floors}</div>}
                    {previewPublicModal.apartmentFloor !== '' &&
                      previewPublicModal.apartmentFloor !== null && (
                        <div>Étage : {previewPublicModal.apartmentFloor}</div>
                      )}
                  </div>
                )}
              </div>

              {/* Équipements visibles sur la fiche publique */}
              {previewPublicModal.amenities?.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Équipements & Commodités
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewPublicModal.amenities.map((am: string) => (
                      <span
                        key={am}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#0056A3] text-[11px] font-semibold"
                      >
                        ✓ {am}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
