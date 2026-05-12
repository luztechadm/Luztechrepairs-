import { 
  collection, 
  getDocs, 
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query, 
  orderBy 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { Diagram, Category } from '../types';

const COLLECTION_NAME = 'diagrams';
const CATEGORIES_COLLECTION = 'categories';

export const diagramService = {
  async list() {
    try {
      const q = query(collection(db, COLLECTION_NAME), orderBy('title', 'asc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Diagram[];
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      return [];
    }
  },

  async listCategories() {
    try {
      const q = query(collection(db, CATEGORIES_COLLECTION), orderBy('name', 'asc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Category[];
    } catch (error) {
       handleFirestoreError(error, OperationType.LIST, CATEGORIES_COLLECTION);
       return [];
    }
  },

  async createCategory(name: string, description: string = '') {
    try {
      const docRef = await addDoc(collection(db, CATEGORIES_COLLECTION), {
        name,
        description,
        createdAt: new Date()
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, CATEGORIES_COLLECTION);
    }
  },

  async create(diagram: Omit<Diagram, 'id'>) {
    try {
      const docRef = await addDoc(collection(db, COLLECTION_NAME), {
        ...diagram,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
    }
  },

  async update(id: string, data: Partial<Diagram>) {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: new Date()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, COLLECTION_NAME);
    }
  },

  async delete(id: string) {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, COLLECTION_NAME);
    }
  },

  async addMockData() {
    const categories = ['Injeção Eletrônica', 'ABS / Freios', 'Airbag', 'Rede CAN', 'Painel / Conforto'];
    const brands = ['Volkswagen', 'Fiat', 'Chevrolet', 'Ford', 'Toyota'];
    
    // Check if data exists first
    const existing = await this.list();
    if (existing.length > 0) return;

    for (const cat of categories) {
      await addDoc(collection(db, CATEGORIES_COLLECTION), { name: cat, description: `Diagramas de ${cat}` });
    }

    for (const brand of brands) {
      await addDoc(collection(db, COLLECTION_NAME), {
        title: `Esquema Elétrico ${brand} Central ECU`,
        category: categories[0],
        brand: brand,
        model: 'Generic 2024',
        fileUrl: '#',
        thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400',
        tags: ['ECU', 'Pinagem', brand],
        createdAt: new Date()
      });
    }
  }
};
