import { useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from './ui/accordion';
import { toast } from 'sonner@2.0.3';

export function AboutUs() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    toast.success('✅ Message sent successfully!', {
      style: {
        background: '#00ff00',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
      duration: 3000,
    });

    // Clear form
    setFormData({
      name: '',
      email: '',
      message: '',
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* About Section */}
        <h2 className="text-center font-orbitron text-4xl mb-6">About Us</h2>
        
        <p className="text-center font-rajdhani text-2xl font-semibold mb-4 leading-relaxed">
          Welcome to Gaming Gear Store, your one-stop destination for the best Gaming Accessories, 
          latest consoles, and High-performance Gaming Gear. Our mission is to provide gamers with 
          top-tier equipment to enhance their gaming experience.
        </p>
        
        <p className="text-center font-rajdhani text-2xl font-semibold mb-8 leading-relaxed">
          Founded in 2025, we have been dedicated to bringing the highest quality products with 
          excellent customer service. Whether you're a casual gamer or a pro, we have the perfect 
          gear for you!
        </p>

        {/* FAQ Section */}
        <h2 className="text-center font-orbitron text-4xl mb-6 mt-12">Frequently Asked Questions</h2>
        
        <Accordion type="single" collapsible className="w-full space-y-4">
          <AccordionItem 
            value="item-1" 
            className="bg-[#1a1a1a] border border-red-600 rounded-lg px-4 data-[state=open]:shadow-[0_0_15px_rgba(255,0,0,0.5)]"
          >
            <AccordionTrigger className="text-white hover:text-red-600 transition-colors font-rajdhani text-xl font-semibold hover:no-underline">
              How do I place an order?
            </AccordionTrigger>
            <AccordionContent className="bg-[#121212] text-gray-300 font-inter rounded-b-lg p-4 -mx-4">
              Browse our shop, add items to your cart, and proceed to checkout. You can create an 
              account for faster orders in the future!
            </AccordionContent>
          </AccordionItem>

          <AccordionItem 
            value="item-2" 
            className="bg-[#1a1a1a] border border-red-600 rounded-lg px-4 data-[state=open]:shadow-[0_0_15px_rgba(255,0,0,0.5)]"
          >
            <AccordionTrigger className="text-white hover:text-red-600 transition-colors font-rajdhani text-xl font-semibold hover:no-underline">
              What payment methods do you accept?
            </AccordionTrigger>
            <AccordionContent className="bg-[#121212] text-gray-300 font-inter rounded-b-lg p-4 -mx-4">
              We accept credit/debit cards, PayPal, and other secure payment methods.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem 
            value="item-3" 
            className="bg-[#1a1a1a] border border-red-600 rounded-lg px-4 data-[state=open]:shadow-[0_0_15px_rgba(255,0,0,0.5)]"
          >
            <AccordionTrigger className="text-white hover:text-red-600 transition-colors font-rajdhani text-xl font-semibold hover:no-underline">
              How long does shipping take?
            </AccordionTrigger>
            <AccordionContent className="bg-[#121212] text-gray-300 font-inter rounded-b-lg p-4 -mx-4">
              Shipping takes 5-7 business days, depending on your location. Expedited shipping options 
              are available at checkout. Your order will display an estimated delivery date when you complete your purchase.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem 
            value="item-4" 
            className="bg-[#1a1a1a] border border-red-600 rounded-lg px-4 data-[state=open]:shadow-[0_0_15px_rgba(255,0,0,0.5)]"
          >
            <AccordionTrigger className="text-white hover:text-red-600 transition-colors font-rajdhani text-xl font-semibold hover:no-underline">
              Do you offer international shipping?
            </AccordionTrigger>
            <AccordionContent className="bg-[#121212] text-gray-300 font-inter rounded-b-lg p-4 -mx-4">
              Yes, we ship to most countries worldwide. Shipping costs and delivery times may vary 
              based on location.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem 
            value="item-5" 
            className="bg-[#1a1a1a] border border-red-600 rounded-lg px-4 data-[state=open]:shadow-[0_0_15px_rgba(255,0,0,0.5)]"
          >
            <AccordionTrigger className="text-white hover:text-red-600 transition-colors font-rajdhani text-xl font-semibold hover:no-underline">
              Can I modify or cancel my order after placing it?
            </AccordionTrigger>
            <AccordionContent className="bg-[#121212] text-gray-300 font-inter rounded-b-lg p-4 -mx-4">
              Orders can be modified or canceled within 24 hours. Contact support as soon as possible 
              for changes.
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Contact Form */}
        <div className="bg-[#1a1a1a] rounded-lg p-8 mt-12 border border-red-600 shadow-[0_0_15px_rgba(255,0,0,0.3)]">
          <h2 className="text-center font-orbitron text-3xl mb-6">Drop Us a Message</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Your Name"
              required
              className="w-full p-3 rounded bg-[#2a2a2a] text-white border border-gray-700 focus:border-red-600 focus:outline-none font-inter"
            />
            
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Your Email"
              required
              className="w-full p-3 rounded bg-[#2a2a2a] text-white border border-gray-700 focus:border-red-600 focus:outline-none font-inter"
            />
            
            <textarea
              name="message"
              value={formData.message}
              onChange={handleChange}
              placeholder="Your Message"
              rows={4}
              required
              className="w-full p-3 rounded bg-[#2a2a2a] text-white border border-gray-700 focus:border-red-600 focus:outline-none font-inter resize-none"
            />
            
            <button
              type="submit"
              className="w-full bg-red-600 text-white px-6 py-3 rounded font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:bg-cyan-400 hover:text-black"
            >
              Send Message
            </button>
          </form>
        </div>

        {/* Contact Info */}
        <div className="mt-12 text-center">
          <h2 className="font-orbitron text-3xl mb-6">Connect with Us</h2>
          <div className="space-y-2 font-rajdhani text-xl">
            <p>
              <span className="text-cyan-400">Email:</span> support@gaminggearstore.com
            </p>
            <p>
              <span className="text-cyan-400">Phone:</span> +91 90 1234 5678
            </p>
            <p>
              <span className="text-cyan-400">Address:</span> 123, Gaming Street, HITEC City, 
              Hyderabad, Telangana, India - 500081
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}