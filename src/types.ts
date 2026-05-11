export interface TempNumber {
  id: string;
  phoneNumber: string;
  country: string;
  countryCode: string; // ISO 2-letter
  status: 'active' | 'inactive';
  createdAt: any;
}

export interface SMSMessage {
  id: string;
  numberId: string;
  from: string;
  text: string;
  receivedAt: any;
}

export interface BlogPost {
  id: string;
  title: string;
  content: string;
  author: string;
  publishedAt: any;
  category: string;
  imageUrl: string;
}
