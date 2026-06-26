// Pincode lookup database
const pincodeDatabase: { [key: string]: { district: string; state: string; country: string } } = {
  // India
  '110001': { district: 'Central Delhi', state: 'Delhi', country: 'IN' },
  '400001': { district: 'Mumbai', state: 'Maharashtra', country: 'IN' },
  '560001': { district: 'Bangalore', state: 'Karnataka', country: 'IN' },
  '600001': { district: 'Chennai', state: 'Tamil Nadu', country: 'IN' },
  '700001': { district: 'Kolkata', state: 'West Bengal', country: 'IN' },
  
  // USA
  '10001': { district: 'Manhattan', state: 'New York', country: 'US' },
  '90001': { district: 'Los Angeles', state: 'California', country: 'US' },
  '60601': { district: 'Chicago', state: 'Illinois', country: 'US' },
  '33101': { district: 'Miami', state: 'Florida', country: 'US' },
  '75201': { district: 'Dallas', state: 'Texas', country: 'US' },
  
  // UK
  'SW1A 1AA': { district: 'Westminster', state: 'London', country: 'UK' },
  'M1 1AA': { district: 'Manchester', state: 'Greater Manchester', country: 'UK' },
  'B1 1AA': { district: 'Birmingham', state: 'West Midlands', country: 'UK' },
  
  // Canada
  'M5H 2N2': { district: 'Toronto', state: 'Ontario', country: 'CA' },
  'H3A 0G4': { district: 'Montreal', state: 'Quebec', country: 'CA' },
  'V6B 1A1': { district: 'Vancouver', state: 'British Columbia', country: 'CA' },
  
  // Australia
  '2000': { district: 'Sydney', state: 'New South Wales', country: 'AU' },
  '3000': { district: 'Melbourne', state: 'Victoria', country: 'AU' },
  '4000': { district: 'Brisbane', state: 'Queensland', country: 'AU' },
  
  // Germany
  '10115': { district: 'Berlin', state: 'Berlin', country: 'DE' },
  '80331': { district: 'Munich', state: 'Bavaria', country: 'DE' },
  '60311': { district: 'Frankfurt', state: 'Hesse', country: 'DE' },
  
  // France
  '75001': { district: 'Paris 1st', state: 'Île-de-France', country: 'FR' },
  '69001': { district: 'Lyon 1st', state: 'Auvergne-Rhône-Alpes', country: 'FR' },
  '13001': { district: 'Marseille 1st', state: 'Provence-Alpes-Côte d\'Azur', country: 'FR' },
  
  // Japan
  '100-0001': { district: 'Chiyoda', state: 'Tokyo', country: 'JP' },
  '530-0001': { district: 'Osaka', state: 'Osaka', country: 'JP' },
  '450-0001': { district: 'Nagoya', state: 'Aichi', country: 'JP' },
  
  // Brazil
  '01000-000': { district: 'São Paulo', state: 'São Paulo', country: 'BR' },
  '20000-000': { district: 'Rio de Janeiro', state: 'Rio de Janeiro', country: 'BR' },
  '30000-000': { district: 'Belo Horizonte', state: 'Minas Gerais', country: 'BR' },
  
  // South Africa
  '0001': { district: 'Pretoria', state: 'Gauteng', country: 'ZA' },
  '8001': { district: 'Cape Town', state: 'Western Cape', country: 'ZA' },
  '4001': { district: 'Durban', state: 'KwaZulu-Natal', country: 'ZA' },
};

export async function lookupPincode(pincode: string): Promise<{ found: boolean; district?: string; state?: string; country?: string }> {
  const normalizedPincode = pincode.trim().toUpperCase();
  const result = pincodeDatabase[normalizedPincode];
  
  if (result) {
    return {
      found: true,
      district: result.district,
      state: result.state,
      country: result.country
    };
  }
  
  return { found: false };
}